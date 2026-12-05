import { BadRequestException } from "@nestjs/common";

export function credentials(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BadRequestException("Invalid request body");
  }
  const { email, password } = body as Record<string, unknown>;
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw new BadRequestException("Enter a valid email address");
  }
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new BadRequestException(
      "Password must be at least 12 characters and at most 72 UTF-8 bytes",
    );
  }
  return { email: email.trim().toLowerCase(), password };
}

export function registration(body: unknown) {
  const login = credentials(body);
  const { name, role } = body as Record<string, unknown>;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    throw new BadRequestException("Name must be between 1 and 100 characters");
  }
  if (role !== "JOB_SEEKER" && role !== "EMPLOYER") {
    throw new BadRequestException("Choose job seeker or employer");
  }
  return { ...login, name: name.trim(), role: role as "JOB_SEEKER" | "EMPLOYER" };
}
