import { HttpErrorResponse } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { email, form, FormField, maxLength, minLength, required } from "@angular/forms/signals";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";

import { firstValueFrom } from "rxjs";

import { localReturnUrl } from "./auth.guard";
import { AuthStore } from "./auth.store";

@Component({
  selector: "auth-page",
  imports: [RouterLink, FormField],
  templateUrl: "./auth-page.html",
  styleUrl: "./auth-page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  public readonly auth = inject(AuthStore);
  public readonly registering = this.route.snapshot.data["registering"] === true;
  public readonly returnUrl = localReturnUrl(this.route.snapshot.queryParamMap.get("returnUrl"));
  public readonly model = signal({
    name: "",
    email: "",
    password: "",
    role: this.route.snapshot.queryParamMap.get("role") === "EMPLOYER" ? "EMPLOYER" : "JOB_SEEKER",
  });
  public readonly fields = form(this.model, (path) => {
    required(path.email);
    email(path.email);
    maxLength(path.email, 254);
    required(path.password);
    minLength(path.password, 12);
    maxLength(path.password, 72);
    if (this.registering) {
      required(path.name);
      maxLength(path.name, 100);
    }
  });
  public readonly busy = signal(false);
  public readonly error = signal("");
  public readonly valid = computed(() => !this.fields().invalid());

  public async submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.busy() || !this.valid()) {
      return;
    }
    this.busy.set(true);
    this.error.set("");
    try {
      await this.auth.initialize();
      await firstValueFrom(
        this.registering ? this.auth.register(this.model()) : this.auth.login(this.model()),
      );
      this.model.update((model) => ({ ...model, password: "" }));
      await this.router.navigateByUrl(this.returnUrl);
    } catch (error) {
      this.error.set(
        error instanceof HttpErrorResponse && typeof error.error?.message === "string"
          ? error.error.message
          : "Could not connect. Please try again.",
      );
    } finally {
      this.busy.set(false);
    }
  }
}
