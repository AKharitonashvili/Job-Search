import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { JobsStore } from "./jobs.store";

@Component({
  selector: "job-search-root",
  imports: [DatePipe],
  templateUrl: "./app.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  readonly store = inject(JobsStore);
}
