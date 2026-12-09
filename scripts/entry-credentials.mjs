const inlineRules = [
  [
    "SSH key",
    /\b(?:ssh-(?:rsa|ed25519)|ecdsa-sha2-[\w-]+)\s+[A-Za-z0-9+/]{32,}={0,2}/gi,
  ],
  ["JWT", /\beyJ[\w-]{4,}\.[\w-]{6,}\.[\w-]{6,}/g],
  [
    "API key",
    /\b(?:sk_(?:live|test)_[\w-]{12,}|AKIA[A-Z0-9]{16}|AIza[\w-]{32,})\b/g,
  ],
  [
    "token",
    /\b(?:gh[pousr]_[\w]{16,}|github_pat_[\w]{20,}|xox[baprs]-[\w-]{16,})\b/g,
  ],
];

const contextualRules = [
  [
    "Authorization header",
    /(\bauthorization["']?\s*[:=]\s*["']?(?:bearer|basic|token)\s+)([A-Za-z\d._~+/=-]{6,})/gi,
  ],
  [
    "API key",
    /(\b(?:x-api-key|api[_ -]?key|client[_ -]?secret)["']?\s*[:=]\s*["']?)([\w.~/+-]{8,})/gi,
  ],
  [
    "token",
    /(\b(?:access|refresh|auth|session)[_ -]?token["']?\s*[:=]\s*["']?)([\w.~/+&=-]{8,})/gi,
  ],
  [
    "cookie",
    /(\b(?:sessionid|connect\.sid|session|auth_token|PHPSESSID)=)([\w.%~+&=/:-]{8,})/gi,
  ],
  ["cookie", /(\b(?:set-)?cookie["']?\s*:\s*[\w.-]+=)([\w.%~+&=/:-]{8,})/gi],
  [
    "password",
    /((?:^|[\s"'({,])(?:passwd|passphrase|password)["']?\s*[:=]\s*["']?)([^\s"'\x60,;<>\]}]{4,})/gi,
  ],
];

export function redactCredentials(source) {
  const findings = [];
  let privateKey = false;
  const lines = source.split("\n").map((original, index) => {
    const report = (type) => findings.push({ type, line: index + 1 });
    if (/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/.test(original)) {
      privateKey = !/-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----/.test(original);
      report("private key");
      return "[REDACTED]";
    }
    if (privateKey) {
      if (/-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----/.test(original))
        privateKey = false;
      return "";
    }
    let line = original;
    for (const [type, rule] of inlineRules) {
      line = line.replace(rule, () => {
        report(type);
        return "[REDACTED]";
      });
    }
    for (const [type, rule] of contextualRules) {
      line = line.replace(rule, (whole, prefix, value) => {
        if (
          /^(?:REDACTED|your[-_]|example[-_]|dummy[-_]|placeholder|env[.-])/i.test(
            value
          )
        )
          return whole;
        report(type);
        return prefix + "[REDACTED]";
      });
    }
    return line;
  });
  return { body: lines.join("\n"), findings };
}
