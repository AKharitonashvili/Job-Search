import { provideRouter } from "@angular/router";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideHttpClient } from "@angular/common/http";
import { AppComponent } from "./app/app.component";

bootstrapApplication(AppComponent, { providers: [provideHttpClient(), provideRouter([])] }).catch(
  (error: unknown) => console.error(error),
);
