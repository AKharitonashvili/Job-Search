import { RouterLink } from "@angular/router";
import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { JobsStore } from "./jobs.store";

@Component({
  selector: "job-search-page",
  imports: [DatePipe, RouterLink],
  templateUrl: "./job-search.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobSearch {
  readonly store = inject(JobsStore);
}
