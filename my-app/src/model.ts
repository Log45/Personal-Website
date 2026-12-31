export type Attachment = { file: string; label: string };
export type Entry = {
  attachments: Attachment[];
  deliverables: { title: string; description: string }[];
  title: string;
  description: string;
  dates: string;
  organization: string;
};
export type Project = {
  title: string;
  description: string;
  category: string;
  demo: string;
  repo: string;
  embed: string;
  media: string[];
};
export type Photo = {
  title: string;
  photo: string;

  highlight: string;
};
export type Profile = Record<
  | "name"
  | "role"
  | "bio"
  | "skills"
  | "email"
  | "github"
  | "linkedin"
  | "portrait"
  | "resume",
  string
>;
export type Site = {
  version: number;
  profile: Profile;
  projects: Project[];
  experience: Entry[];
  education: School[];
  folders: { title: string; photos: Photo[] }[];
};
export type Session = {
  site: Site;
  owner: boolean;
  github: boolean;
  sso: boolean;
  password: boolean;
};
export async function request(path: string, data?: unknown) {
  const raw = data instanceof File;
  const res = await fetch("/api/" + path, {
    method: path === "site" ? (data ? "PUT" : "GET") : "POST",
    headers: {
      "X-Portfolio": "editor",
      "Content-Type": raw ? data.type : "application/json",
    },
    body: raw ? data : JSON.stringify(data),
  });
  if (!res.ok) throw Error(await res.text());
  return res.status === 204 ? null : res.json();
}

export type Course = { title: string; grade: string; graduate: boolean };
export type Semester = {
  season: string;
  year: string;
  gpa: string;
  courses: Course[];
};
export type School = {
  attachments: Attachment[];
  title: string;
  organization: string;
  dates: string;
  kind: string;
  gpa: string;
  notes: string;
  degrees: { level: string; subject: string; year: string }[];
  tests: { name: string; score: string }[];
  semesters: Semester[];
};
