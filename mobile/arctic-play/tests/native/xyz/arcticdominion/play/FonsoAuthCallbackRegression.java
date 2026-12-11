package xyz.arcticdominion.play;

public final class FonsoAuthCallbackRegression {
    public static void main(String[] args) {
        String ticket = String.join("", java.util.Collections.nCopies(43, "a"));
        String other = String.join("", java.util.Collections.nCopies(43, "b"));
        String base = "antarcticgaming.co.fonso://auth?ticket=";
        check(ticket.equals(FonsoAuthCallback.ticket(base+ticket)));
        String[] bad = { null, "", "arcticplay://auth?ticket="+ticket,
            "https://auth?ticket="+ticket, "antarcticgaming.co.fonso://room?ticket="+ticket,
            "antarcticgaming.co.fonso://user@auth?ticket="+ticket,
            "antarcticgaming.co.fonso://auth:443?ticket="+ticket,
            "antarcticgaming.co.fonso://auth/?ticket="+ticket,
            base+ticket+"&ticket="+other, base+ticket+"&extra=1", base+ticket+"#x",
            base+"%61"+ticket.substring(1), base+ticket.substring(1), base+ticket+"a",
            "antarcticgaming.co.fonso:auth?ticket="+ticket,
            "antarcticgaming.co.fonso://auth.evil.test?ticket="+ticket };
        for (String s : bad) check(FonsoAuthCallback.ticket(s)==null);
        FonsoAuthCallback.Gate gate = new FonsoAuthCallback.Gate();
        check(ticket.equals(gate.accept(base+ticket)));
        check(gate.accept(base+ticket)==null);
        check(gate.accept(base+ticket+"&extra=1")==null);
        check(other.equals(gate.accept(base+other)));
        check(gate.accept(base+other)==null);
        String start="https://articweb3.onrender.com/arctic-play/wallet/?attempt="+ticket;
        check(AuthBrowserUrl.allowed(start+"&provider=para&client=fonso"));
        check(!AuthBrowserUrl.allowed(start+"&provider=para&client=fonso&client=other"));
        check(!AuthBrowserUrl.allowed(start.replace("articweb3.onrender.com","articweb3.onrender.com.evil.test")+"&provider=para&client=fonso"));
        check(!AuthBrowserUrl.allowed(start+"&provider=other&client=fonso"));
        System.out.println("FonsoAuthCallbackRegression: 26 checks passed");
    }
    private static void check(boolean condition) {
        if (!condition) throw new AssertionError("Auth URL or callback regression");
    }
}
