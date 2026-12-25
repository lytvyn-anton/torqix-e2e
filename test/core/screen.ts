import { LoadingComponent } from '#core/loading-component';

/**
 * A whole screen. Its root is the screen's container, never a field or a section: those scroll out
 * of view, and `waitForHidden` would then pass while the screen is still open.
 */
export abstract class Screen extends LoadingComponent {}
