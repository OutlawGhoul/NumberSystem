import BaseConverter from "./BaseConverter";

export default function App() {
  return (
    <main className="min-h-dvh bg-neutral-50 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
      <div className="mx-auto max-w-2xl p-6">
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">
            Numbersystem Converter
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Decimal to Binary / Octal / Hexadecimal (BigInt accurate).
          </p>
        </header>

        <BaseConverter />

        <footer className="mt-10 text-xs text-neutral-500">
          © {new Date().getFullYear()} - built with React + Typescript +
          Tailwind
        </footer>
      </div>
    </main>
  );
}
