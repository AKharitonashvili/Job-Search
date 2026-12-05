import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";

import { AuthStore } from "./auth/auth.store";

@Component({
  selector: "job-search-root",
  imports: [RouterOutlet],
  template: "<router-outlet />",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  public constructor() {
    void inject(AuthStore).initialize();
  }
}
