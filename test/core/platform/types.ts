export type ScrollDirection = 'down' | 'up';

/** Everything that differs between Android and iOS. Nothing outside this folder asks which one runs. */
export interface PlatformDriver {
  capabilities(): WebdriverIO.Capabilities;
  readonly connectionRetryTimeout: number;
  /** Driver settings and one-off waits, once the session is up. */
  setUpSession(): Promise<void>;

  byTestId(id: string): string;
  /** Elements whose testID matches the regular expression. */
  byTestIdPattern(pattern: string): string;
  byText(text: string): string;
  /** The first scrollable view on screen. */
  readonly firstScrollable: string;
  /** The attribute an element reports its testID in. */
  readonly testIdAttribute: string;
  /** Where a radio or checkbox keeps its state. */
  readonly checkedState: { attribute: string; on: string | RegExp };

  isOnScreen(element: WebdriverIO.Element): Promise<boolean>;
  /** Scrolls the container by about half its height and tells whether it moved. */
  scroll(container: WebdriverIO.Element, direction: ScrollDirection): Promise<boolean>;
  /** Brings an element into view in one step, where the platform can; it may leave it off screen. */
  scrollIntoView?(element: WebdriverIO.Element): Promise<void>;
  /** Puts away an on-screen keyboard that would be in the way of a scroll gesture. */
  dismissKeyboard(containerSelector: string, owner: string): Promise<void>;
  /** Types into a text field; `where` names the field in an error. */
  type(field: WebdriverIO.Element, value: string, where: string): Promise<void>;

  /** The app under test as the session reported it. */
  appId(): string;
  clearApp(): Promise<void>;
  /** Closes what the system shows on its own after a sign-in. */
  dismissSignInPrompt(): Promise<void>;

  readonly logTypes: readonly string[];
  readonly videoExtension: string;
  startRecording(): Promise<void>;
  /** Stops the recording; returns the video as base64. */
  stopRecording(): Promise<string>;
}
