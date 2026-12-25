/** An entry of `driver.getLogs`. */
export interface LogEntry {
  timestamp: number;
  level: string;
  message: string;
}

/** `07-23 18:10:44.092 12154 12154 E AndroidRuntime: text` -> `['AndroidRuntime', 'text']`. */
const logcatLine = /^\S+ \S+ +\d+ +\d+ [A-Z] (.*?) *: (.*)$/;

/**
 * Why the app crashed, from logcat: the exception of a Java or JavaScript crash, the signal of a
 * native one. Other processes crash on an emulator too, so the crash must name the app's own.
 */
export function androidCrash(entries: readonly LogEntry[], appId: string): string | undefined {
  const lines = entries.map(({ message }) => {
    const [, tag, text = ''] = logcatLine.exec(message) ?? [];
    return { tag, text };
  });
  // FATAL EXCEPTION: main / Process: <app>, PID: 1 / <the exception> / at ...
  const java = lines.filter(({ tag }) => tag === 'AndroidRuntime').map(({ text }) => text);
  const process = java.findIndex((text) => /^Process: ([\w.]+)/.exec(text)?.[1] === appId);
  if (process !== -1) return java[process + 1] ?? 'fatal exception';
  // pid: 1, tid: 1, name: x  >>> <app> <<< / ... / signal 11 (SIGSEGV), ...
  const native = lines.filter(({ tag }) => tag === 'DEBUG').map(({ text }) => text);
  const header = native.findIndex((text) => text.includes(`>>> ${appId} <<<`));
  if (header === -1) return undefined;
  return native.slice(header).find((text) => text.startsWith('signal ')) ?? 'native crash';
}

interface CrashReport {
  exception?: { type?: string; signal?: string };
  termination?: { indicator?: string };
}

/**
 * Why the app crashed, from the simulator's crash reports (`.ips`: a line of JSON about the report,
 * then the report as JSON). System processes of the simulator crash too, so the bundle id must match.
 */
export function iosCrash(entries: readonly LogEntry[], appId: string): string | undefined {
  for (const { message } of entries) {
    const end = message.indexOf('\n');
    const header = parse(message.slice(0, end)) as { bundleID?: string } | undefined;
    if (end === -1 || header?.bundleID !== appId) continue;
    const { exception, termination } = (parse(message.slice(end)) ?? {}) as CrashReport;
    const details = [exception?.type, exception?.signal, termination?.indicator].filter(Boolean);
    return details.join(', ') || 'crash report without a reason';
  }
  return undefined;
}

/** Entries of the system log are not JSON. */
function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}
