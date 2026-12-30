import type { APIRoleSelectComponent } from 'discord-api-types/v10';
import { AutoSelectComponent } from './auto-select-component.js';

/** A role selection menu. */
export class RoleSelectComponent extends AutoSelectComponent<APIRoleSelectComponent> {}
