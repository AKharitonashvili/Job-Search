import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";

import { AuthStore } from "./auth/auth.store";
import { JobsStore } from "./jobs.store";

@Component({
  selector: "job-search-page",
  imports: [DatePipe, RouterLink],
  templateUrl: "./job-search.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobSearch {
  public readonly auth = inject(AuthStore);
  public readonly store = inject(JobsStore);
}
