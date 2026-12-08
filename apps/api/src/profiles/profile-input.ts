import { BadRequestException } from "@nestjs/common";

function bodyFields(body: unknown, allowed: string[]): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BadRequestException("Expected a profile object");
  }
  const fields = body as Record<string, unknown>;
  if (!Object.keys(fields).length || Object.keys(fields).some((key) => !allowed.includes(key))) {
    throw new BadRequestException("Profile contains unsupported fields");
  }
  return fields;
}

function text(
  value: unknown,
  key: string,
  max: number,
  required = false,
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null && !required) {
    return null;
  }
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) {
    throw new BadRequestException(
      `${key} must be ${required ? "1 to" : "at most"} ${max} characters`,
    );
  }
  return value.trim() || null;
}

function url(value: unknown, key: string, linkedin = false): string | null | undefined {
  const parsed = text(value, key, 2048);
  if (!parsed) {
    return parsed;
  }
  try {
    const link = new URL(parsed);
    if (
      !["http:", "https:"].includes(link.protocol) ||
      link.username ||
      link.password ||
      (linkedin && link.hostname !== "linkedin.com" && !link.hostname.endsWith(".linkedin.com"))
    ) {
      throw new Error("Invalid URL");
    }
    return link.toString();
  } catch {
    throw new BadRequestException(
      `${key} must be a valid ${linkedin ? "LinkedIn " : "HTTP(S) "}URL`,
    );
  }
}

export function profileInput(body: unknown, role: "JOB_SEEKER" | "EMPLOYER") {
  const fields = bodyFields(
    body,
    role === "EMPLOYER"
      ? ["name"]
      : ["name", "location", "skills", "experience", "portfolioUrl", "linkedinUrl"],
  );
  const name = text(fields.name, "Name", 100, true) ?? undefined;
  if (role === "EMPLOYER") {
    return { name };
  }
  let skills: string[] | undefined;
  if (fields.skills !== undefined) {
    if (
      !Array.isArray(fields.skills) ||
      fields.skills.length > 30 ||
      !fields.skills.every(
        (skill: unknown) =>
          typeof skill === "string" && skill.trim().length > 0 && skill.trim().length <= 50,
      )
    ) {
      throw new BadRequestException("Provide up to 30 skills of 1 to 50 characters each");
    }
    skills = [...new Set((fields.skills as string[]).map((skill) => skill.trim()))];
  }
  return {
    name,
    skills,
    location: text(fields.location, "Location", 120),
    experience: text(fields.experience, "Experience", 5000),
    portfolioUrl: url(fields.portfolioUrl, "Portfolio"),
    linkedinUrl: url(fields.linkedinUrl, "LinkedIn", true),
  };
}

export function companyInput(body: unknown, create: boolean) {
  const fields = bodyFields(body, ["name", "description", "location", "website"]);
  if (create && fields.name === undefined) {
    throw new BadRequestException("Company name is required");
  }
  return {
    name: text(fields.name, "Company name", 100, true) ?? undefined,
    description: text(fields.description, "Description", 5000),
    location: text(fields.location, "Location", 120),
    website: url(fields.website, "Website"),
  };
}
