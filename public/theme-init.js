try {
        const saved = localStorage.getItem('app_global_theme');
        const theme = saved === 'dark' || (saved === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.colorScheme = theme;
        const palette = localStorage.getItem('app_color_palette');
        document.documentElement.dataset.palette = ['ink', 'sage', 'latte', 'lavender', 'rose', 'graphite'].includes(palette) ? palette : 'ink';
      } catch { /* Use the stylesheet default when storage is unavailable. */ }
