import { CourseModule } from '../types/lms';
import { MODULES_M1_M2 } from './modulesM1M2';
import { MODULE_3 } from './modulesM3';
import { MODULES_M3_M4 } from './modulesM3M4';
import { MODULES_M5_M6 } from './modulesM5M6';
import { MODULES_M7 } from './modulesM7';
import { MODULES_M8_M9 } from './modulesM8M9';

export const COURSE_MODULES: CourseModule[] = [
  ...MODULES_M1_M2,
  MODULE_3,
  ...MODULES_M3_M4.filter((m) => m.id !== 'm3'),
  ...MODULES_M5_M6,
  ...MODULES_M7,
  ...MODULES_M8_M9,
];
