import React, { useEffect, useMemo, useState } from "react";

// ===== HELPERS =====
const BASES = [
  {
    key: "bin",
    base: 2 as const,
    label: "Binary",
    prefix: "0b",
    pattern: /^[+-]?[01_\s]*$/i,
  },
  {
    key: "oct",
    base: 8 as const,
    label: "Octal",
    prefix: "0o",
    pattern: /^[+-]?[0-7_\s]*$/i,
  },
  {
    key: "dec",
    base: 10 as const,
    label: "Decimal",
    prefix: "",
    pattern: /^[+-]?[0-9_\s]*$/i,
  },
  {
    key: "hex",
    base: 16 as const,
    label: "Hexadecimal",
    prefix: "0x",
    pattern: /^[+-]?[0-9a-f_\s]*$/i,
  },
] as const;

type BaseKey = (typeof BASES)[number]["key"];

function sanitizeRaw(input: string) {
  return input.replaceAll(" ", "").replaceAll("_", "");
}

function stripPrefixForBase(s: string, base: 2 | 8 | 10 | 16) {
  const x = s.toLowerCase();
  if (base === 2 && x.startsWith("0b")) return s.slice(2);
  if (base === 8 && x.startsWith("0o")) return s.slice(2);
  if (base === 16 && x.startsWith("0x")) return s.slice(2);
  // For base 10, no prefix to strip
  return s;
}

function parseToBigInt(
  from: BaseKey,
  raw: string
): { value?: bigint; error?: string } {
  const meta = BASES.find((b) => b.key === from)!;
  if (!raw || raw === "+" || raw === "-")
    return { error: "Please Enter a number." };
  if (!meta.pattern.test(raw))
    return { error: `Invalid Character for ${meta.label}.` };

  const s0 = sanitizeRaw(raw);
  const sign = s0.startsWith("-") ? -1n : 1n;
  const bodySigned =
    s0.startsWith("+") || s0.startsWith("-") ? s0.slice(1) : s0;
  const body = stripPrefixForBase(bodySigned, meta.base);
  if (body === "") return { error: "Please Enter Digits." };

  const digits = body.toLowerCase();
  const table: Record<string, number> = Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [String(i), i]).concat(
      Array.from({ length: 6 }, (_, i) => [String.fromCharCode(97 + i), 10 + i])
    )
  );

  let acc = 0n;
  const B = BigInt(meta.base);
  for (const ch of digits) {
    const v = table[ch];
    if (v === undefined) return { error: `Invalid Character: ${ch}` };
    if (v >= meta.base)
      return { error: `Digit ${ch} not allowed for base ${meta.base}.` };
    acc = acc * B + BigInt(v);
  }
  return { value: sign * acc };
}

function toBaseString(
  v: bigint,
  base: 2 | 8 | 10 | 16,
  uppercase = false,
  withPrefix = false
) {
  const neg = v < 0n;
  const abs = neg ? -v : v;
  const s = abs.toString(base as 2 | 8 | 10 | 16);
  const body = uppercase ? s.toUpperCase() : s;
  const pref = base === 2 ? "0b" : base === 8 ? "0o" : base === 16 ? "0x" : "";
  return (neg ? "-" : "") + (withPrefix ? pref : "") + body;
}

// ===== Theme =====
function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const stored =
      typeof window !== "undefined" ? localStorage.getItem("theme") : null;
    if (stored === "light" || stored === "dark") return stored;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  return {
    theme,
    setTheme,
    toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
  };
}

function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: "light" | "dark";
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="px-3 py-1 rounded-full border shadow-sm text-sm hover:shadow active:scale-[0.98] dark:border-neutral-700 dark:bg-neutral-800"
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
    >
      {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1000);
        } catch {
          // Ignore
        }
      }}
      className="text-sm rounded-xl px-3 py-1 shadow border hover:shadow-md active:scale-[0.98] dark:border-neutral-700 dark:bg-neutral-800"
      aria-label="Copy value"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function Chip({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1 rounded-full border shadow-sm text-sm hover:shadow dark:border-neutral-700 dark:bg-neutral-800"
    >
      {children}
    </button>
  );
}

// ===== App =====
export default function BaseConverter() {
  const themeCtl = useTheme();

  const [inputs, setInputs] = useState<Record<BaseKey, string>>({
    bin: "101010",
    oct: "52",
    dec: "42",
    hex: "2A",
  });
  const [activeError, setActiveError] = useState<string | null>(null);
  const [lastEdited, setLastEdited] = useState<BaseKey>("dec");
  const [outBase, setOutBase] = useState<2 | 8 | 10 | 16>(16);
  const [withPrefix, setWithPrefix] = useState(true);

  const big = useMemo(() => {
    const { value, error } = parseToBigInt(lastEdited, inputs[lastEdited]);
    setActiveError(error ?? null);
    return value;
  }, [inputs, lastEdited]);

  const synced = useMemo(() => {
    if (big === undefined) return inputs;
    const next: Record<BaseKey, string> = { ...inputs };
    next.dec = toBaseString(big, 10, false, false);
    next.bin = toBaseString(big, 2, false, false);
    next.oct = toBaseString(big, 8, false, false);
    next.hex = toBaseString(big, 16, true, false);
    return next;
  }, [inputs, big]);

  const outValue = useMemo(() => {
    if (big === undefined) return "";
    return toBaseString(big, outBase, outBase === 16, withPrefix);
  }, [big, outBase, withPrefix]);

  function handleChange(key: BaseKey, s: string) {
    setLastEdited(key);
    setInputs((prev) => ({ ...prev, [key]: s }));
  }

  function setExample(x: string) {
    setLastEdited("dec");
    setInputs((prev) => ({ ...prev, dec: x }));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          Numbersystem converter
        </h2>
        <div className="flex gap-2">
          <Chip onClick={() => setExample("42")}>42</Chip>
          <Chip onClick={() => setExample("1337")}>1337</Chip>
          <Chip onClick={() => setExample("-255")}>-255</Chip>
          <Chip onClick={() => setExample("9007199254740993")}>2^53</Chip>
          <ThemeToggle theme={themeCtl.theme} onToggle={themeCtl.toggle} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Decimal"
          placeholder="e. g. -255 or 1337"
          value={synced.dec}
          onChange={(s) => handleChange("dec", s)}
          help="Digits 0-9, optional ±"
        />
        <Field
          label="Binary"
          placeholder="e. g. 0b1010 or 1010"
          value={synced.bin}
          onChange={(s) => handleChange("bin", s)}
          help="Digits 0/1, optional 0b, ±"
        />
        <Field
          label="Octal"
          placeholder="e. g. 0o52 or 52"
          value={synced.oct}
          onChange={(s) => handleChange("oct", s)}
          help="Digits 0-7, optional 0o, ±"
        />
        <Field
          label="Hexadecimal"
          placeholder="e. g. 0x2A or 2A"
          value={synced.hex}
          onChange={(s) => handleChange("hex", s)}
          help="Digits 0-9 A-F, optional 0x, ±"
        />
      </div>

      {activeError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {activeError}
        </div>
      )}

      <div className="rounded-2xl border bg-white shadow-sm p-4 flex items-center gap-4 dark:bg-neutral-800 dark:border-neutral-700">
        <div className="flex-1">
          <div className="text-xs uppercase tracking-wide text-neutral-500 mb-1 dark:text-neutral-400">
            Output
          </div>
          <div className="font-mono text-lg break-all">{outValue || "—"}</div>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="rounded-xl border p-2 dark:bg-neutral-900 dark:border-neutral-700"
            value={outBase}
            onChange={(e) =>
              setOutBase(Number(e.target.value) as 2 | 8 | 10 | 16)
            }
            aria-label="Target-base"
          >
            <option value={2}>Binary</option>
            <option value={8}>Octal</option>
            <option value={10}>Decimal</option>
            <option value={16}>Hexadecimal</option>
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={withPrefix}
              onChange={(e) => setWithPrefix(e.target.checked)}
            />
            Prefix (0b/0o/0x)
          </label>
          <CopyBtn text={outValue} />
        </div>
      </div>

      <div className="rounded-2xl border p-4 bg-white shadow-sm dark:bg-neutral-800 dark:border-neutral-700">
        <h3 className="font-semibold">Hints</h3>
        <ul className="list-disc pl-5 mt-2 text-sm text-neutral-700 space-y-1 dark:text-neutral-300">
          <li>Underlines and spaces are ignored.</li>
          <li>Optional prefixes (0b/0o/0x) are allowed.</li>
          <li>Negative number are possible in all base-systems</li>
          <li>Big whole numbers are possible thanks to BigInt.</li>
        </ul>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  help,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1">{label}</span>
      <input
        className="w-full rounded-2xl border p-3 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono dark:bg-neutral-900 dark:border-neutral-700"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {help && (
        <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">
          {help}
        </span>
      )}
    </label>
  );
}
