import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { providePrimeNG } from 'primeng/config';
import { routes } from './app.routes';
import { credenciais } from './core/credenciais';
import { TRADUCAO_PRIMENG } from './core/traducao-primeng';
import { AuthApi } from './feature/auth/auth-api';

const Tema = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{lime.50}',
      100: '{lime.100}',
      200: '{lime.200}',
      300: '{lime.300}',
      400: '{lime.400}',
      500: '{lime.500}',
      600: '{lime.600}',
      700: '{lime.700}',
      800: '{lime.800}',
      900: '{lime.900}',
      950: '{lime.950}',
    },
    surface: {
      0: '#ffffff',
      50: '{slate.50}',
      100: '{slate.100}',
      200: '{slate.200}',
      300: '{slate.300}',
      400: '{slate.400}',
      500: '{slate.500}',
      600: '{slate.600}',
      700: '{slate.700}',
      800: '{slate.800}',
      900: '{slate.900}',
      950: '{slate.950}',
    },
  },
  components: {
    sidebar: {
      layout: {
        background: 'light-dark({surface.50}, {surface.950})',
      },
      main: {
        background: 'light-dark({surface.50}, {surface.950})',
        floatingBackground: 'light-dark({surface.50}, {surface.950})',
      },
      panel: {
        background: 'light-dark({surface.50}, {surface.950})',
      },
    },
    datepicker: {
      dropdown: {
        background: 'transparent',
        hoverBackground: 'light-dark({primary.50}, color-mix(in srgb, {primary.color}, transparent 96%))',
        activeBackground: 'light-dark({primary.100}, color-mix(in srgb, {primary.color}, transparent 84%))',
        borderColor: 'light-dark({primary.200}, {primary.700})',
        hoverBorderColor: 'light-dark({primary.200}, {primary.700})',
        activeBorderColor: 'light-dark({primary.200}, {primary.700})',
        color: '{primary.color}',
        hoverColor: '{primary.color}',
        activeColor: '{primary.color}',
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAppInitializer(async () => {
      const auth = inject(AuthApi);
      const roteador = inject(Router);
      const destino = await auth.tratarRetorno();
      await auth.preparar();
      if (destino) {
        await roteador.navigateByUrl(destino);
      }
    }),
    provideHttpClient(withInterceptors([credenciais])),
    providePrimeNG({
      translation: TRADUCAO_PRIMENG,
      theme: {
        preset: Tema,
        options: {
          darkModeSelector: '.app-dark',
          cssLayer: {
            name: 'primeng',
            order: 'theme, base, primeng',
          },
        },
      },
      license: 'eyJpZCI6ImZhNTE4ODBjLTZmYjgtNDgwYy05NWRjLWRlZjUwOTRmZTc4MiIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3ODI4Njg3MzcsImV4cCI6MTgxNDQwNDczN30.eum715FOi634PRZySq0JL5fouTEx71uPyeogaqxhd1EITgx1gZuGmlWpr0T5HV3XnhB3pVPTxjkMt5xs7YV2Dg',
    }),
  ],
};
