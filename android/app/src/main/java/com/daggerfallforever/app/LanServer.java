package com.daggerfallforever.app;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.Charset;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

/**
 * LAN play, as Minecraft PE has it. Three small things, none of which knows the game:
 *   LanServer        the port friends connect to. It speaks HTTP and WebSocket to them and passes every word to the
 *                    page's worker (android/lan/host-worker.js), which runs the game's own relay.
 *   LanServer.Finder worlds open on this Wi-Fi, by their announcements - and, where a router eats those, by asking
 *                    every address of the network once.
 *   LanServer.Bridge a friend's side: a loopback port piped to the host's, since the game talks to 127.0.0.1 alone.
 * No Android classes here and no anonymous ones or lambdas (the SDK's d8 crashes on this build's).
 */
public final class LanServer {
    static final int PORT = 7777;
    static final int FIND_PORT = 7778;
    static final int BRIDGE_PORT = 7779;
    private static final String HELLO = "DFULAN1 ";
    private static final String ASK = "DFULAN?";
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final int MESSAGE_MAX = 4 * 1024 * 1024;
    private static final long BACKLOG_MAX = 8L * 1024 * 1024;
    private static final long WAIT_MS = 15000;
    private static final int CONNECTIONS_MAX = 160;

    private final String key;
    private final String name;
    private final int port;
    private final AtomicInteger ids = new AtomicInteger();
    private final Map<Integer, Conn> conns = new ConcurrentHashMap<Integer, Conn>();
    private ServerSocket door;
    private DatagramSocket voice;
    private volatile Conn line;
    private volatile boolean open;
    private volatile String error = "";
    private volatile String state = "{\"players\":0,\"max\":10}";

    LanServer(String name, String key, int port) { this.name = name; this.key = key; this.port = port; }

    String name() { return name; }
    boolean isOpen() { return open; }

    synchronized void start() throws IOException {
        ServerSocket s = new ServerSocket();
        s.setReuseAddress(true);
        try { s.bind(new InetSocketAddress(port), 64); } catch (IOException e) { s.close(); throw e; }
        door = s;
        open = true;
        run(new Accept(), "lan-door");
        run(new Announce(), "lan-voice");
    }

    synchronized void stop() {
        open = false;
        shut(door);
        DatagramSocket v = voice;
        if (v != null) v.close();
        for (Conn c : conns.values()) c.drop();
        Conn l = line;
        if (l != null) l.drop();
    }

    /** What the Co-op tab shows: whether the world stands, who plays, this phone's addresses, and what went wrong. */
    String status() {
        StringBuilder ips = new StringBuilder();
        for (String a : addresses()) ips.append(ips.length() > 0 ? "," : "").append(quote(a));
        return "{\"open\":" + open + ",\"ready\":" + (line != null) + ",\"name\":" + quote(name) + ",\"port\":" + port
            + ",\"error\":" + quote(error) + ",\"ips\":[" + ips + "],\"state\":" + state + "}";
    }

    // ---- the door ----------------------------------------------------

    final class Accept implements Runnable {
        @Override
        public void run() {
            while (open) {
                Socket s = null;
                try {
                    s = door.accept();
                    if (conns.size() >= CONNECTIONS_MAX) { shut(s); continue; }
                    s.setTcpNoDelay(true);
                    s.setSoTimeout(20000);   // a head that never comes holds no thread for long
                    Conn c = new Conn(ids.incrementAndGet(), s);
                    LanServer.run(c, "lan-" + c.id);
                } catch (IOException e) {
                    shut(s);
                    if (open) pause(200);
                }
            }
        }
    }

    /** One connection: a page's question, or a player's socket, or the worker's own line. */
    final class Conn implements Runnable {
        final int id;
        final Socket socket;
        final LinkedBlockingQueue<byte[]> out = new LinkedBlockingQueue<byte[]>();
        final AtomicLong waiting = new AtomicLong();
        final LinkedBlockingQueue<String[]> answers = new LinkedBlockingQueue<String[]>();
        private volatile boolean said;   // the worker knows of it
        volatile boolean dead;

        Conn(int id, Socket s) { this.id = id; this.socket = s; }

        @Override
        public void run() {
            int code = 1006;
            String why = "";
            try {
                InputStream in = new BufferedInputStream(socket.getInputStream(), 16384);
                String head = readHead(in);
                if (head == null) return;
                String[] first = head.substring(0, head.indexOf("\r\n")).split(" ");
                if (first.length < 2) return;
                String method = first[0], path = first[1], wsKey = header(head, "sec-websocket-key");
                String addr = socket.getInetAddress().getHostAddress();
                if (wsKey == null) { page(in, head, method, path, addr); return; }
                if (path.startsWith("/lan/host")) {
                    if (!socket.getInetAddress().isLoopbackAddress() || !path.equals("/lan/host?k=" + key)) { http(403, "{\"error\":\"no\"}"); return; }
                    shake(wsKey);
                    worker(in);
                    return;
                }
                conns.put(id, this);
                if (!(said = tell("O" + id + "\n{\"path\":" + quote(path) + ",\"addr\":" + quote(addr) + "}"))) { http(503, "{\"error\":\"starting\"}"); return; }
                String[] a = answers.poll(WAIT_MS, java.util.concurrent.TimeUnit.MILLISECONDS);
                if (a == null || !"A".equals(a[0])) { http(a == null ? 503 : number(a[1], 500), a == null ? "{\"error\":\"busy\"}" : a[2]); return; }
                shake(wsKey);
                socket.setSoTimeout(0);
                LanServer.run(new Writer(this), "lan-w" + id);
                byte[] prefix = ("M" + id + "\n").getBytes(UTF8);
                while (!dead) {
                    Message m = read(in, this);
                    if (m.op == 8) { code = m.code; why = m.reason; queue(frame(8, m.data)); break; }
                    Conn l = line;
                    if (l == null) break;
                    l.queue(frame(1, prefix, m.data));
                }
            } catch (Exception e) {
                // a line dropped: said below
            } finally {
                conns.remove(id);
                if (said) {
                    tell("C" + id + "\n" + code + " " + why);
                }
                if (line == this) line = null;
                close();
            }
        }

        /** A page's question (the sign-in, the world's card), put to the worker. */
        private void page(InputStream in, String head, String method, String path, String addr) throws Exception {
            if ("OPTIONS".equals(method)) { http(204, ""); return; }
            int n = Math.max(0, Math.min(4096, number(header(head, "content-length"), 0)));
            byte[] body = new byte[n];
            fill(in, body, n);
            conns.put(id, this);
            try {
                if (!tell("H" + id + "\n{\"method\":" + quote(method) + ",\"path\":" + quote(path) + ",\"addr\":" + quote(addr) + ",\"body\":" + quote(new String(body, UTF8)) + "}")) {
                    http(503, "{\"error\":\"starting\"}");
                    return;
                }
                String[] a = answers.poll(WAIT_MS, java.util.concurrent.TimeUnit.MILLISECONDS);
                http(a == null ? 503 : number(a[1], 500), a == null ? "{\"error\":\"busy\"}" : a[2]);
            } finally { conns.remove(id); }
        }

        /** The worker's line: every word of the relay's for a player comes down it. */
        private void worker(InputStream in) throws Exception {
            socket.setSoTimeout(0);
            LanServer.run(new Writer(this), "lan-line");
            for (Conn c : conns.values()) if (c.said) c.drop();   // a new worker knows none of the old one's players
            line = this;
            while (!dead) {
                Message m = read(in, this);
                if (m.op == 8) return;
                byte[] d = m.data;
                int nl = 0;
                while (nl < d.length && d[nl] != '\n') nl++;
                if (nl < 2 || nl >= d.length) continue;
                char kind = (char) d[0];
                if (kind == 'M') {
                    Conn c = conns.get(number(new String(d, 1, nl - 1, UTF8), -1));
                    if (c != null) c.queue(frame(1, slice(d, nl + 1)));
                    continue;
                }
                String body = new String(d, nl + 1, d.length - nl - 1, UTF8);
                if (kind == 'S') { state = body; continue; }
                if (kind == 'E') { error = body; continue; }
                Conn c = conns.get(number(new String(d, 1, nl - 1, UTF8), -1));
                if (c == null) continue;
                if (kind == 'A') c.answers.add(new String[]{ "A", "", "" });
                else if (kind == 'R' || kind == 'P') {
                    int k = body.indexOf('\n');
                    c.answers.add(new String[]{ "R", k < 0 ? body : body.substring(0, k), k < 0 ? "" : body.substring(k + 1) });
                } else if (kind == 'X') {
                    int k = body.indexOf(' ');
                    int code = number(k < 0 ? body : body.substring(0, k), 1000);
                    byte[] why = (k < 0 ? "" : body.substring(k + 1)).getBytes(UTF8);
                    byte[] p = new byte[2 + Math.min(120, why.length)];
                    p[0] = (byte) (code >> 8); p[1] = (byte) code;
                    System.arraycopy(why, 0, p, 2, p.length - 2);
                    c.queue(frame(8, p));
                    c.queue(new byte[0]);   // the last thing written
                }
            }
        }

        private void shake(String wsKey) throws Exception {
            MessageDigest sha = MessageDigest.getInstance("SHA-1");
            String accept = base64(sha.digest((wsKey + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(UTF8)));
            socket.getOutputStream().write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n").getBytes(UTF8));
        }

        private void http(int status, String body) throws IOException {
            byte[] b = body.getBytes(UTF8);
            OutputStream o = socket.getOutputStream();
            o.write(("HTTP/1.1 " + status + " " + (status < 300 ? "OK" : "Refused") + "\r\nContent-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\n"
                + "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Allow-Private-Network: true\r\nCache-Control: no-store\r\n"
                + "Content-Length: " + b.length + "\r\nConnection: close\r\n\r\n").getBytes(UTF8));
            o.write(b);
            o.flush();
        }

        /** To be written by the connection's own thread: one slow phone holds up nobody else's words. */
        void queue(byte[] f) {
            if (dead) return;
            long cap = this == line ? BACKLOG_MAX * 4 : BACKLOG_MAX;
            if (waiting.addAndGet(f.length) > cap) { drop(); return; }
            out.add(f);
        }

        void drop() { dead = true; out.add(new byte[0]); answers.add(new String[]{ "R", "503", "{\"error\":\"closed\"}" }); shut(socket); }

        private void close() {
            if (!dead && !out.isEmpty()) pause(300);   // the goodbye goes out first
            dead = true;
            out.add(new byte[0]);
            shut(socket);
        }
    }

    static final class Writer implements Runnable {
        private final Conn c;
        Writer(Conn c) { this.c = c; }
        @Override
        public void run() {
            try {
                OutputStream o = c.socket.getOutputStream();
                while (true) {
                    byte[] f = c.out.take();
                    if (f.length == 0) break;
                    o.write(f);
                    c.waiting.addAndGet(-f.length);
                }
            } catch (Exception e) { /* the reader's end says it */ }
            c.dead = true;
            shut(c.socket);
        }
    }

    private boolean tell(String s) {
        long until = System.currentTimeMillis() + (s.charAt(0) == 'C' ? 0 : WAIT_MS);   // the page may still be loading its worker
        while (line == null && open && System.currentTimeMillis() < until && error.isEmpty()) pause(50);
        Conn l = line;
        if (l == null) return false;
        l.queue(frame(1, s.getBytes(UTF8)));
        return true;
    }

    // ---- WebSocket frames (RFC 6455) ----------------------------------

    static final class Message { int op; byte[] data; int code = 1005; String reason = ""; }

    /** The next whole message: text (1), or the close (8). Pings are answered here. */
    private static Message read(InputStream in, Conn c) throws IOException {
        ByteArrayOutputStream parts = null;
        while (true) {
            int b0 = one(in), b1 = one(in);
            boolean fin = (b0 & 0x80) != 0, masked = (b1 & 0x80) != 0;
            int op = b0 & 15;
            long len = b1 & 127;
            if (len == 126) len = ((long) one(in) << 8) | one(in);
            else if (len == 127) { len = 0; for (int i = 0; i < 8; i++) len = (len << 8) | one(in); }
            if (!masked || len < 0 || len + (parts == null ? 0 : parts.size()) > MESSAGE_MAX) throw new IOException("bad frame");
            byte[] mask = new byte[4];
            fill(in, mask, 4);
            byte[] d = new byte[(int) len];
            fill(in, d, d.length);
            for (int i = 0; i < d.length; i++) d[i] ^= mask[i & 3];
            if (op == 9) { c.queue(frame(10, d)); continue; }
            if (op == 10) continue;
            if (op == 8) {
                Message m = new Message();
                m.op = 8;
                m.data = d.length > 125 ? new byte[0] : d;
                if (d.length >= 2) { m.code = ((d[0] & 255) << 8) | (d[1] & 255); m.reason = new String(d, 2, d.length - 2, UTF8); }
                return m;
            }
            if (fin && parts == null) { Message m = new Message(); m.op = 1; m.data = d; return m; }
            if (parts == null) parts = new ByteArrayOutputStream();
            parts.write(d);
            if (fin) { Message m = new Message(); m.op = 1; m.data = parts.toByteArray(); return m; }
        }
    }

    private static byte[] frame(int op, byte[]... parts) {
        int n = 0;
        for (byte[] p : parts) n += p.length;
        int h = n < 126 ? 2 : n < 65536 ? 4 : 10;
        byte[] f = new byte[h + n];
        f[0] = (byte) (0x80 | op);
        if (h == 2) f[1] = (byte) n;
        else if (h == 4) { f[1] = 126; f[2] = (byte) (n >> 8); f[3] = (byte) n; }
        else { f[1] = 127; for (int i = 0; i < 4; i++) f[9 - i] = (byte) (n >> (8 * i)); }
        int at = h;
        for (byte[] p : parts) { System.arraycopy(p, 0, f, at, p.length); at += p.length; }
        return f;
    }

    // ---- being found ---------------------------------------------------

    private String card() { return HELLO + "{\"name\":" + quote(name) + ",\"port\":" + port + ",\"state\":" + state + "}"; }

    /** The world said aloud on the network, and to whoever asks. */
    final class Announce implements Runnable {
        @Override
        public void run() {
            byte[] buf = new byte[256];
            while (open) {
                DatagramSocket s = null;
                try {
                    s = listener(FIND_PORT);
                    voice = s;
                    s.setSoTimeout(1500);
                    long next = 0;
                    while (open) {
                        if (System.currentTimeMillis() >= next) {
                            next = System.currentTimeMillis() + 1500;
                            if (line != null) shout(s, card());
                        }
                        try {
                            DatagramPacket p = new DatagramPacket(buf, buf.length);
                            s.receive(p);
                            if (line != null && new String(p.getData(), 0, p.getLength(), UTF8).startsWith(ASK)) {
                                byte[] c = card().getBytes(UTF8);
                                s.send(new DatagramPacket(c, c.length, p.getAddress(), p.getPort()));
                            }
                        } catch (java.net.SocketTimeoutException quiet) { /* say it again */ }
                    }
                } catch (Exception e) { if (open) pause(3000); } finally { if (s != null) s.close(); }
            }
        }
    }

    /** The worlds open on this Wi-Fi. */
    static final class Finder {
        private static final long GONE_MS = 7000;
        private final Map<String, String[]> found = new ConcurrentHashMap<String, String[]>();   // host -> card, when, how
        private volatile boolean on;
        private DatagramSocket ear;

        synchronized void start() {
            if (on) return;
            on = true;
            LanServer.run(new Listen(), "lan-find");
            LanServer.run(new Sweep(), "lan-sweep");
        }
        synchronized void stop() { on = false; if (ear != null) ear.close(); found.clear(); }

        /** [{ host, port, name, state }] - never this phone's own. */
        String list() {
            StringBuilder o = new StringBuilder("[");
            long now = System.currentTimeMillis();
            Set<String> mine = new HashSet<String>(addresses());
            for (Map.Entry<String, String[]> e : found.entrySet()) {
                if (now - Long.parseLong(e.getValue()[1]) > (e.getValue()[2].equals("swept") ? 25000 : GONE_MS)) { found.remove(e.getKey()); continue; }
                if (mine.contains(e.getKey())) continue;
                o.append(o.length() > 1 ? "," : "").append("{\"host\":").append(quote(e.getKey())).append(",\"card\":").append(e.getValue()[0]).append("}");
            }
            return o.append("]").toString();
        }
        /** Words off the network: a world's announcement, or nothing. */
        void hear(String host, String t) {
            if (t.startsWith(HELLO) && t.contains("\"name\":\"") && t.contains("\"max\":")) heard(host, cardOf(t.substring(HELLO.length()), digits(t, "port")), "heard");
        }
        private void heard(String host, String card, String how) { found.put(host, new String[]{ card, String.valueOf(System.currentTimeMillis()), how }); }

        final class Listen implements Runnable {
            @Override
            public void run() {
                byte[] buf = new byte[1024];
                while (on) {
                    DatagramSocket s = null;
                    try {
                        s = listener(FIND_PORT);
                        ear = s;
                        s.setSoTimeout(1200);
                        while (on) {
                            shout(s, ASK);
                            long until = System.currentTimeMillis() + 1200;
                            while (on && System.currentTimeMillis() < until) {
                                try {
                                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                                    s.receive(p);
                                    String t = new String(p.getData(), 0, p.getLength(), UTF8);
                                    hear(p.getAddress().getHostAddress(), t);
                                } catch (java.net.SocketTimeoutException quiet) { break; }
                            }
                        }
                    } catch (Exception e) { if (on) pause(1500); } finally { if (s != null) s.close(); }
                }
            }
        }

        /** Some routers pass no announcement on: then every address of the network is asked, a few times a minute at most. */
        final class Sweep implements Runnable {
            private final AtomicInteger activeKnockers = new AtomicInteger();
            @Override
            public void run() {
                pause(2500);
                while (on) {
                    if ((found.isEmpty() || hasSwept()) && activeKnockers.get() == 0) {
                        LinkedBlockingQueue<String> todo = new LinkedBlockingQueue<String>(neighbours());
                        activeKnockers.set(32);
                        for (int i = 0; i < 32; i++) LanServer.run(new Knock(todo, activeKnockers), "lan-knock");
                        for (int i = 0; on && activeKnockers.get() > 0 && i < 100; i++) pause(100);
                    }
                    for (int i = 0; on && i < 80; i++) pause(100);
                }
            }
            private boolean hasSwept() { for (String[] v : found.values()) if (v[2].equals("swept")) return true; return false; }
        }
        final class Knock implements Runnable {
            private final LinkedBlockingQueue<String> todo;
            private final AtomicInteger left;
            Knock(LinkedBlockingQueue<String> todo, AtomicInteger left) { this.todo = todo; this.left = left; }
            @Override
            public void run() {
                String host;
                while (on && (host = todo.poll()) != null) {
                    String c = LanServer.ask(host, PORT, 450);
                    if (c != null) heard(host, c, "swept");
                }
                left.decrementAndGet();
            }
        }
    }

    /** A host's card by its own word, or null: whether a world answers at this address. */
    static String ask(String host, int port, int ms) {
        Socket s = new Socket();
        try {
            s.connect(new InetSocketAddress(host, port), ms);
            s.setSoTimeout(Math.max(1500, ms * 3));
            s.getOutputStream().write(("GET /private/info HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n").getBytes(UTF8));
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[2048];
            int n;
            InputStream in = s.getInputStream();
            while (o.size() < 8192 && (n = in.read(b)) > 0) o.write(b, 0, n);
            String t = o.toString("UTF-8");
            int at = t.indexOf("\r\n\r\n");
            String j = at < 0 ? "" : t.substring(at + 4).trim();
            int from = j.indexOf('{'), to = j.lastIndexOf('}');
            if (!t.startsWith("HTTP/1.1 200") || from < 0 || to < from || !j.contains("\"max\"")) return null;
            j = j.substring(from, to + 1);
            return cardOf(j, port);
        } catch (Exception e) { return null; } finally { shut(s); }
    }

    /** A world's card made anew from what another device said: whatever came, what the page reads is whole JSON. */
    static String cardOf(String j, int port) {
        return "{\"name\":" + quote(text(j, "name")) + ",\"port\":" + (port > 0 && port < 65536 ? port : PORT) + ",\"state\":{\"players\":" + digits(j, "players") + ",\"max\":" + digits(j, "max") + "}}";
    }

    // ---- a friend's side -------------------------------------------------

    /** 127.0.0.1:port piped byte for byte to the host. */
    static final class Bridge {
        final String host;
        final int hostPort;
        private ServerSocket door;
        private volatile boolean open;
        private final Set<Socket> socks = Collections.newSetFromMap(new ConcurrentHashMap<Socket, Boolean>());

        Bridge(String host, int hostPort) { this.host = host; this.hostPort = hostPort; }

        int start(int port) throws IOException {
            ServerSocket s = new ServerSocket();
            s.setReuseAddress(true);
            InetAddress me = InetAddress.getByName("127.0.0.1");
            try { s.bind(new InetSocketAddress(me, port), 64); } catch (IOException taken) {
                s.close();
                s = new ServerSocket();
                s.bind(new InetSocketAddress(me, 0), 64);
            }
            door = s;
            open = true;
            LanServer.run(new Take(), "lan-bridge");
            return s.getLocalPort();
        }
        void stop() { open = false; shut(door); for (Socket s : socks) shut(s); }

        final class Take implements Runnable {
            @Override
            public void run() {
                while (open) {
                    try { LanServer.run(new Join(door.accept()), "lan-join"); } catch (IOException e) { if (open) pause(200); }
                }
            }
        }
        final class Join implements Runnable {
            private final Socket near;
            Join(Socket near) { this.near = near; }
            @Override
            public void run() {
                Socket far = new Socket();
                socks.add(near); socks.add(far);
                try {
                    far.connect(new InetSocketAddress(host, hostPort), 6000);
                    far.setTcpNoDelay(true); near.setTcpNoDelay(true);
                    Thread back = LanServer.run(new Pipe(far, near), "lan-back");
                    new Pipe(near, far).run();
                    back.join(5000);
                } catch (Exception e) { /* the game sees a closed line and tries again */ } finally {
                    shut(near); shut(far);
                    socks.remove(near); socks.remove(far);
                }
            }
        }
    }
    static final class Pipe implements Runnable {
        private final Socket from, to;
        Pipe(Socket from, Socket to) { this.from = from; this.to = to; }
        @Override
        public void run() {
            try {
                InputStream in = from.getInputStream();
                OutputStream out = to.getOutputStream();
                byte[] b = new byte[16384];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                to.shutdownOutput();
            } catch (Exception e) { shut(from); shut(to); }
        }
    }

    // ---- the network -----------------------------------------------------

    /** This phone's own addresses on Wi-Fi or its hotspot. */
    static List<String> addresses() {
        List<String> out = new ArrayList<String>();
        for (InterfaceAddress a : links()) out.add(a.getAddress().getHostAddress());
        return out;
    }
    private static List<InterfaceAddress> links() {
        List<InterfaceAddress> out = new ArrayList<InterfaceAddress>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                try {
                    if (!n.isUp() || n.isLoopback() || n.isPointToPoint() || n.getName().startsWith("rmnet") || n.getName().startsWith("ccmni")) continue;   // never the mobile network
                } catch (Exception e) { continue; }
                for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address) out.add(a);
            }
        } catch (Exception e) { /* none */ }
        return out;
    }
    private static List<String> neighbours() {
        List<String> out = new ArrayList<String>();
        for (InterfaceAddress a : links()) {
            if (!a.getAddress().isSiteLocalAddress()) continue;
            byte[] b = a.getAddress().getAddress();
            for (int i = 1; i < 255; i++) if (i != (b[3] & 255)) out.add((b[0] & 255) + "." + (b[1] & 255) + "." + (b[2] & 255) + "." + i);
        }
        return out;
    }
    private static DatagramSocket listener(int port) throws IOException {
        DatagramSocket s = new DatagramSocket(null);
        s.setReuseAddress(true);
        s.setBroadcast(true);
        try { s.bind(new InetSocketAddress(port)); } catch (IOException e) { s.close(); throw e; }
        return s;
    }
    private static void shout(DatagramSocket s, String text) {
        byte[] b = text.getBytes(UTF8);
        Set<InetAddress> to = new HashSet<InetAddress>();
        try { to.add(InetAddress.getByName("255.255.255.255")); } catch (Exception e) { /* by the links alone */ }
        for (InterfaceAddress a : links()) if (a.getBroadcast() != null) to.add(a.getBroadcast());
        for (InetAddress a : to) try { s.send(new DatagramPacket(b, b.length, a, FIND_PORT)); } catch (Exception e) { /* that network is off */ }
    }

    // ---- small things ------------------------------------------------------

    static Thread run(Runnable r, String name) { Thread t = new Thread(null, r, name, 256 * 1024); t.setDaemon(true); t.start(); return t; }
    static void pause(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
    static void shut(java.io.Closeable c) { if (c != null) try { c.close(); } catch (IOException e) { /* closed */ } }
    private static int one(InputStream in) throws IOException { int b = in.read(); if (b < 0) throw new EOFException(); return b; }
    private static void fill(InputStream in, byte[] to, int n) throws IOException { int at = 0; while (at < n) { int k = in.read(to, at, n - at); if (k < 0) throw new EOFException(); at += k; } }
    private static byte[] slice(byte[] d, int from) { byte[] o = new byte[d.length - from]; System.arraycopy(d, from, o, 0, o.length); return o; }
    private static int number(String s, int none) { try { return Integer.parseInt(s.trim()); } catch (Exception e) { return none; } }
    private static String readHead(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        int run = 0;
        while (o.size() < 16384) {
            int b = in.read();
            if (b < 0) return null;
            o.write(b);
            run = b == (run % 2 == 0 ? '\r' : '\n') ? run + 1 : b == '\r' ? 1 : 0;
            if (run == 4) return o.toString("UTF-8");
        }
        return null;
    }
    private static String header(String head, String name) {
        for (String l : head.split("\r\n")) { int c = l.indexOf(':'); if (c > 0 && l.substring(0, c).trim().equalsIgnoreCase(name)) return l.substring(c + 1).trim(); }
        return null;
    }
    static String quote(String s) {
        StringBuilder o = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') o.append('\\').append(c);
            else if (c < 32 || c == 0x2028 || c == 0x2029) o.append(String.format("\\u%04x", (int) c));
            else o.append(c);
        }
        return o.append('"').toString();
    }
    private static String text(String json, String field) {
        int at = json.indexOf("\"" + field + "\":\"");
        if (at < 0) return "World";
        StringBuilder o = new StringBuilder();
        for (int i = at + field.length() + 4; i < json.length() && o.length() < 60; i++) {
            char c = json.charAt(i);
            if (c == '"') break;
            if (c == '\\' && i + 1 < json.length()) { c = json.charAt(++i); if (c != '"' && c != '\\') continue; }
            o.append(c);
        }
        return o.toString();
    }
    private static int digits(String json, String field) {
        int at = json.indexOf("\"" + field + "\":");
        if (at < 0) return 0;
        int i = at + field.length() + 3, n = 0;
        while (i < json.length() && Character.isDigit(json.charAt(i)) && n < 10000) n = n * 10 + json.charAt(i++) - '0';
        return n;
    }
    private static final String B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    private static String base64(byte[] d) {   // android.util's needs Android, java.util's needs Android 8
        StringBuilder o = new StringBuilder();
        for (int i = 0; i < d.length; i += 3) {
            int v = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
            o.append(B64.charAt(v >> 18)).append(B64.charAt(v >> 12 & 63)).append(i + 1 < d.length ? B64.charAt(v >> 6 & 63) : '=').append(i + 2 < d.length ? B64.charAt(v & 63) : '=');
        }
        return o.toString();
    }
}
