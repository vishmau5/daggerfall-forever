package com.daggerfallforever.app;

/** Whether a backup's text was written to its end: a write cut short (the app closed under it) leaves half a file. */
final class SaveFile {
    private SaveFile() { }

    /** One JSON object, closed where the text ends. Read in place: a backup can be many megabytes. */
    static boolean whole(String s) {
        if (s == null) return false;
        int i = 0, end = s.length(), depth = 0;
        while (end > 0 && s.charAt(end - 1) <= ' ') end--;
        while (i < end && s.charAt(i) <= ' ') i++;
        if (i >= end || s.charAt(i) != '{') return false;
        boolean text = false;
        for (; i < end; i++) {
            char c = s.charAt(i);
            if (text) {
                if (c == '\\') i++;
                else if (c == '"') text = false;
            } else if (c == '"') text = true;
            else if (c == '{' || c == '[') depth++;
            else if ((c == '}' || c == ']') && --depth == 0) return i == end - 1;
        }
        return false;
    }
}
