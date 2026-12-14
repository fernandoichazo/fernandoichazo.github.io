// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
    site: "https://fernandoichazo.github.io",
    redirects: {
        '/perfil': '/es/perfil',
        '/proyectos': '/es/proyectos',
        '/certificaciones': '/es/certificaciones',
        '/acerca-de-mi': '/es/acerca-de-mi'
    },
    prefetch: {
        prefetchAll: true,
        defaultStrategy: 'viewport'
    }
});
