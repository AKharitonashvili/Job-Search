import { HttpErrorResponse } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, effect, inject, signal } from "@angular/core";
import { form, FormField, maxLength, required } from "@angular/forms/signals";
import { RouterLink } from "@angular/router";

import type { MyCompany } from "@job-search/shared-types";
import { firstValueFrom } from "rxjs";

import { AuthStore } from "../auth/auth.store";
import { ProfileStore } from "./profile.store";

const emptyCompany = () => ({ name: "", description: "", location: "", website: "" });

@Component({
  selector: "profile-page",
  imports: [RouterLink, FormField],
  providers: [ProfileStore],
  templateUrl: "./profile-page.html",
  styleUrl: "./profile-page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  public readonly auth = inject(AuthStore);
  public readonly store = inject(ProfileStore);
  public readonly model = signal({
    name: "",
    location: "",
    skills: "",
    experience: "",
    portfolioUrl: "",
    linkedinUrl: "",
  });
  public readonly fields = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 100);
    maxLength(path.location, 120);
    maxLength(path.experience, 5000);
    maxLength(path.portfolioUrl, 2048);
    maxLength(path.linkedinUrl, 2048);
  });
  public readonly saving = signal(false);
  public readonly error = signal("");
  public readonly saved = signal(false);
  public readonly companyVisible = signal(false);
  public readonly editingCompany = signal<string | null>(null);
  public readonly companyModel = signal(emptyCompany());
  public readonly companyFields = form(this.companyModel, (path) => {
    required(path.name);
    maxLength(path.name, 100);
    maxLength(path.description, 5000);
    maxLength(path.location, 120);
    maxLength(path.website, 2048);
  });
  public readonly companySaving = signal(false);
  public readonly companyError = signal("");
  public readonly companySaved = signal(false);

  public constructor() {
    effect(() => {
      if (!this.store.profile.hasValue()) {
        return;
      }
      const data = this.store.profile.value();
      if (data.role === "JOB_SEEKER") {
        this.model.set({
          name: data.profile.name,
          location: data.profile.location ?? "",
          skills: data.profile.skills.join(", "),
          experience: data.profile.experience ?? "",
          portfolioUrl: data.profile.portfolioUrl ?? "",
          linkedinUrl: data.profile.linkedinUrl ?? "",
        });
      } else {
        this.model.set({
          name: data.profile.name,
          location: "",
          skills: "",
          experience: "",
          portfolioUrl: "",
          linkedinUrl: "",
        });
      }
    });
  }

  public async save(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.saving() || this.fields().invalid()) {
      return;
    }
    this.saving.set(true);
    this.error.set("");
    this.saved.set(false);
    const data = this.model();
    const profile =
      this.auth.user()?.role === "EMPLOYER"
        ? { name: data.name }
        : {
            ...data,
            skills: data.skills
              .split(",")
              .map((skill) => skill.trim())
              .filter(Boolean),
          };
    try {
      await firstValueFrom(this.store.saveProfile(profile));
      this.saved.set(true);
    } catch (error) {
      this.error.set(this.message(error));
    } finally {
      this.saving.set(false);
    }
  }

  public editCompany(company?: MyCompany): void {
    if (this.companySaving()) {
      return;
    }
    this.editingCompany.set(company?.id ?? null);
    this.companyModel.set(
      company
        ? {
            name: company.name,
            description: company.description ?? "",
            location: company.location ?? "",
            website: company.website ?? "",
          }
        : emptyCompany(),
    );
    this.companyError.set("");
    this.companySaved.set(false);
    this.companyVisible.set(true);
  }

  public async saveCompany(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.companySaving() || this.companyFields().invalid()) {
      return;
    }
    this.companySaving.set(true);
    this.companyError.set("");
    this.companySaved.set(false);
    try {
      await firstValueFrom(this.store.saveCompany(this.editingCompany(), this.companyModel()));
      this.companyVisible.set(false);
      this.companySaved.set(true);
    } catch (error) {
      this.companyError.set(this.message(error));
    } finally {
      this.companySaving.set(false);
    }
  }

  private message(error: unknown): string {
    return error instanceof HttpErrorResponse && typeof error.error?.message === "string"
      ? error.error.message
      : "Could not save your changes. Please try again.";
  }
}
