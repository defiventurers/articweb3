import java.io.OutputStream;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.jar.JarFile;

// Read every entry to trigger JAR validation and require the pinned single signer.
class CheckBundle {
    public static void main(String[] args) throws Exception {
        int count = 0;
        try (var jar = new JarFile(args[0], true)) {
            var entries = jar.entries();
            while (entries.hasMoreElements()) {
                var e = entries.nextElement();
                if (e.isDirectory() || e.getName().startsWith("META-INF/")) continue;
                try (var in = jar.getInputStream(e)) { in.transferTo(OutputStream.nullOutputStream()); }
                var signers = e.getCodeSigners();
                if (signers == null || signers.length != 1) throw new SecurityException(e.getName());
                var cert = signers[0].getSignerCertPath().getCertificates().get(0);
                var sha = MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
                if (!HexFormat.of().formatHex(sha).equals(args[1])) throw new SecurityException(e.getName());
                count++;
            }
        }
        if (count == 0) throw new SecurityException("Empty bundle");
        System.out.println(count);
    }
}
