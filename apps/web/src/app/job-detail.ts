import { DatePipe } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";

import { jobLabel, jobSalary } from "./job-presentation";
import { JobsApiService } from "./jobs-api.service";

@Component({
  selector: "job-detail-page",
  imports: [DatePipe, RouterLink],
  templateUrl: "./job-detail.html",
  styleUrl: "./job-detail.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobDetailPage {
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  public readonly job = inject(JobsApiService).detail(() => this.params()?.get("id") ?? null);
  public readonly unavailable = computed(() => {
    const error = this.job.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });
  public readonly label = jobLabel;
  public readonly salary = jobSalary;
}
