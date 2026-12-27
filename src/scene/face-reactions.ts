import type { CloseView, DriveEvent, FetchItem } from "./contract";
import type { RobotFace } from "./face";

const RECOVER_MS = 1500;

/** What the robot's face does while the visitor drives it or looks at it closely. */
export class FaceReactions {
  private readonly face: RobotFace;
  private driving = false;
  private working = false;
  private seen: FetchItem | undefined;
  private recovering: ReturnType<typeof setTimeout> | undefined;

  constructor(face: RobotFace) {
    this.face = face;
  }

  onCloseView(view: CloseView, open: boolean) {
    if (view === "drive") this.driving = open;
    if (!open && (view === "drive" || view === "speaker" || view === "face")) this.face.calm();
  }

  onDrive(event: DriveEvent) {
    const { face } = this;
    switch (event.type) {
      case "sees":
        if (event.item === this.seen) return;
        this.seen = event.item;
        if (this.working || !this.driving) return;
        if (event.item) face.found(event.item);
        else face.calm();
        return;
      case "approaching":
        this.working = true;
        face.search();
        return;
      case "grabbed":
        if (event.item) face.found(event.item, false);
        return;
      case "done":
        this.working = false;
        face.calm();
        face.clap();
        return;
      case "blocked":
        face.search();
        clearTimeout(this.recovering);
        this.recovering = setTimeout(() => {
          face.calm();
        }, RECOVER_MS);
        return;
      case "returning":
        this.working = true;
        return;
      case "ready":
        this.working = false;
    }
  }

  dispose() {
    clearTimeout(this.recovering);
  }
}
