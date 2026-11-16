import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { restaurarTema } from './app/core/tema';

restaurarTema();

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
