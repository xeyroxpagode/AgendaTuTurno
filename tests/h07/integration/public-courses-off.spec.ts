import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../../../apps/api/src/app.js";
import { database, runtime } from "../../../apps/api/src/lib/runtime.js";

/**
 * TP27 · REV-C08.02/03/05 · PRO-34
 * Discovery pública apagada por defecto; el flag es reversible en QA.
 * La administración Staff y la ocupación de agenda no se tocan.
 */

let businessId: string;
let courseId: string;
const original = process.env.PUBLIC_COURSES_ENABLED;

beforeAll(async () => {
  const target = new URL(runtime.databaseUrl);
  if (target.hostname !== "127.0.0.1" || !target.pathname.startsWith("/youngkingz_") || !target.pathname.includes("_qa_")) {
    throw new Error("Discovery reversible requiere una base QA local aislada");
  }
  businessId = randomUUID();
  courseId = randomUUID();
  delete process.env.PUBLIC_COURSES_ENABLED;
  const sql = database.client;
  await sql.begin(async (tx) => {
    await tx`insert into business.businesses(id,provisioning_key,display_name,timezone,status)
      values (${businessId},${businessId},'Barbería Curso QA','America/Argentina/Buenos_Aires','ACTIVE')`;
    const [person] = await tx`insert into iam.persons(first_name) values ('Autor QA') returning id`;
    const [account] = await tx`insert into iam.user_accounts(person_id,status) values (${person!.id},'ACTIVE') returning id`;
    await tx`insert into courses.courses(id,business_id,title,status,published_at,created_by_account_id)
      values (${courseId},${businessId},'Curso publicado QA','PUBLISHED',now(),${account!.id}),
             (${randomUUID()},${businessId},'Borrador privado QA','DRAFT',null,${account!.id})`;
  });
});
afterAll(() => {
  if (original === undefined) delete process.env.PUBLIC_COURSES_ENABLED;
  else process.env.PUBLIC_COURSES_ENABLED = original;
});

describe("cursos públicos apagados (TP27)", () => {
  it("API pública de cursos responde no disponible sin filtrar datos (flag off por defecto)", async () => {
    const app = await buildApp();
    try {
      const list = await app.inject({ method: "GET", url: `/v1/public/businesses/${businessId}/courses` });
      expect(list.statusCode).toBe(404);
      expect(list.body).not.toContain(courseId);
      expect(list.body).not.toContain("Curso publicado QA");
      const businesses = await app.inject({ method: "GET", url: "/v1/public/course-businesses" });
      expect(businesses.statusCode).toBe(200);
      expect(businesses.json()).toEqual({ data: [] });
    } finally { await app.close(); }
  });

  it("el flag es reversible: con PUBLIC_COURSES_ENABLED=true la consulta vuelve a operar", async () => {
    const app = await buildApp();
    try {
      const url = `/v1/public/businesses/${businessId}/courses`;
      const snapshot = () => database.client`select id,title,status,revision,published_at from courses.courses where business_id=${businessId} order by id`;
      const before = await snapshot();
      process.env.PUBLIC_COURSES_ENABLED = "true";
      const list = await app.inject({ method: "GET", url });
      expect(list.statusCode).toBe(200);
      expect(list.json().data.courses).toEqual([expect.objectContaining({ id: courseId, title: "Curso publicado QA" })]);
      expect(list.json().data.sessions).toEqual([]);
      const businesses = await app.inject({ method: "GET", url: "/v1/public/course-businesses" });
      expect(businesses.statusCode).toBe(200);
      expect(businesses.json().data).toContainEqual({ id: businessId, name: "Barbería Curso QA" });
      delete process.env.PUBLIC_COURSES_ENABLED;
      const disabled = await app.inject({ method: "GET", url });
      expect(disabled.statusCode).toBe(404);
      expect(disabled.body).not.toContain(courseId);
      expect(await snapshot()).toEqual(before);
    } finally { await app.close(); delete process.env.PUBLIC_COURSES_ENABLED; }
  });
});
