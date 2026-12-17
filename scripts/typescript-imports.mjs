import { registerHooks } from 'node:module';

// Next resolves these extensionless imports at build time. Node needs the extension.
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context); }
    catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND' || !specifier.startsWith('.') || !context.parentURL?.endsWith('.ts')) throw error;
      return next(specifier + '.ts', context);
    }
  },
});
