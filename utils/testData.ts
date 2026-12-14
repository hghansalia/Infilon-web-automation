import { faker } from '@faker-js/faker';
import { IncidentInput } from '../pages/IncidentCreateForm';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name} (see .env.example)`);
  return value;
}

export const credentials = () => ({
  username: requireEnv('APP_USERNAME'),
  password: requireEnv('APP_PASSWORD'),
});

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** A readable, unique two-word title for tests that must not be confused with the main incident. */
export function uniqueTitle(): string {
  return `${capitalize(faker.word.adjective())} ${capitalize(faker.word.noun())}`;
}

/** Builds the incident from the task: candidate's own name as title; the "Production" location. */
export function buildIncident(): IncidentInput {
  return {
    title: requireEnv('CANDIDATE_NAME'),
    type: 'Incident',
    description: faker.lorem.sentence(),
    location: 'Production Area',
  };
}
