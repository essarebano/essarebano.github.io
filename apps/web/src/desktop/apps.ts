import { projectDemoUrl } from '../portfolio/demo.ts';
import { repository } from '../portfolio/profiles.ts';
import type { AppManifest } from '@portfolio/runtime';
import type { IconName } from '@portfolio/ui';

export const apps = [
  {
    id: 'profile',
    title: 'Profile',
    initial: { x: 60, y: 45, width: 530, height: 575 },
    minimum: { width: 300, height: 250 },
  },
  {
    id: 'projects',
    title: 'Projects',
    initial: { x: 155, y: 88, width: 580, height: 560 },
    minimum: { width: 310, height: 250 },
  },
  {
    id: 'terminal',
    title: 'Terminal',
    initial: { x: 110, y: 74, width: 850, height: 550 },
    minimum: { width: 330, height: 230 },
  },
  {
    id: 'architecture',
    title: 'Architecture',
    initial: { x: 88, y: 54, width: 610, height: 490 },
    minimum: { width: 290, height: 220 },
  },
  {
    id: 'files',
    title: 'File explorer',
    initial: { x: 65, y: 50, width: 420, height: 390 },
    minimum: { width: 285, height: 240 },
  },
  {
    id: 'editor',
    title: 'Text editor',
    initial: { x: 175, y: 95, width: 575, height: 430 },
    minimum: { width: 290, height: 260 },
  },
  {
    id: 'settings',
    title: 'Settings',
    initial: { x: 45, y: 32, width: 420, height: 425 },
    minimum: { width: 280, height: 230 },
  },
] satisfies (AppManifest & { id: IconName })[];

export type AppId = (typeof apps)[number]['id'];
export const titleOf = (id: string) => apps.find((app) => app.id === id)?.title;

export interface RecoveryLink {
  label: string;
  href: string;
}

export function recoveryLink(
  id: string,
  demoRequested: boolean,
): RecoveryLink | undefined {
  switch (id) {
    case 'architecture':
      return {
        label: 'Architecture guide',
        href: repository.architecture,
      };
    case 'terminal':
      return {
        label: 'Standalone Terminal',
        href: demoRequested ? projectDemoUrl : '/terminal.html',
      };
    case 'projects':
      return { label: 'Projects web page', href: '/projects/' };
    case 'profile':
      return { label: 'Profile web page', href: '/about/' };
  }
}
