import type { LogEntry } from '#core/platform/crash';

export type ScrollDirection = 'down' | 'up';

/** Everything that differs between Android and iOS. Nothing outside this folder asks which one runs. */
export interface PlatformDriver {
  /** The environment variable with the e-mail of this platform's test account. */
  readonly accountVariable: string;
  capabilities(): WebdriverIO.Capabilities;
  /** The client's limit for starting a session. */
  readonly connectionRetryTimeout: number;
  /** Limit for one test, hooks apart. */
  readonly testTimeout: number;
  /** Driver and client settings, once the session is up. */
  setUpSession(): Promise<void>;

  byTestId(id: string): string;
  /** Elements whose testID matches the regular expression. */
  byTestIdPattern(pattern: string): string;
  /** The first scrollable view on screen. */
  readonly firstScrollable: string;
  /** The attribute an element reports its testID in. */
  readonly testIdAttribute: string;
  /** Where a radio or checkbox keeps its state. */
  readonly checkedState: { attribute: string; on: string | RegExp };

  /** Whether `text` is one of the texts the element shows. */
  showsText(element: WebdriverIO.Element, text: string): Promise<boolean>;
  isOnScreen(element: WebdriverIO.Element): Promise<boolean>;
  /** Scrolls the container by about half its height and tells whether it moved. */
  scroll(container: WebdriverIO.Element, direction: ScrollDirection): Promise<boolean>;
  /** Puts away an on-screen keyboard in the way of a scroll gesture; tells whether there was one. */
  dismissKeyboard(containerSelector: string, owner: string): Promise<boolean>;
  /** Types into a text field; `where` names the field in an error. */
  type(field: WebdriverIO.Element, value: string, where: string): Promise<void>;

  /** The app under test as the session reported it. */
  appId(): string;
  clearApp(): Promise<void>;
  /** Opens a deep link in the app under test, without the system asking which app to use. */
  openLink(url: string): Promise<void>;
  /** Closes what the system shows on its own after a sign-in. */
  dismissSignInPrompt(): Promise<void>;

  readonly logTypes: readonly string[];
  /** Why the app under test crashed, if these device log entries say it did. */
  findCrash(entries: readonly LogEntry[]): string | undefined;
  readonly videoExtension: string;
  startRecording(): Promise<void>;
  /** Stops the recording; returns the video as base64. */
  stopRecording(): Promise<string>;
}
