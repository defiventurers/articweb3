package xyz.arcticdominion.play;

import java.net.URI;

/** Only an exact FONSO one-use-ticket callback may enter the auth bridge.
 *  A syntactically valid callback is NOT authentication: the existing server
 *  exchange still requires the locally generated PKCE verifier.
 */
public final class FonsoAuthCallback {
    private FonsoAuthCallback() { }

    public static String ticket(String value) {
        if (value == null || value.length() > 160) return null;
        try {
            URI uri = new URI(value);
            if (!"antarcticgaming.co.fonso".equals(uri.getScheme())
                    || !"auth".equals(uri.getRawAuthority())
                    || !"".equals(uri.getRawPath())
                    || uri.getRawFragment() != null) return null;
            String q = uri.getRawQuery();
            if (q == null || !q.matches("ticket=[A-Za-z0-9_-]{43}")) return null;
            return q.substring(7);
        } catch (Exception ignored) { return null; }
    }

    /** In-process duplicate delivery guard for activity results and deep links. */
    public static final class Gate {
        private String lastAccepted;
        public String accept(String value) {
            String next = ticket(value);
            if (next == null || next.equals(lastAccepted)) return null;
            lastAccepted = next;
            return next;
        }
    }
}
