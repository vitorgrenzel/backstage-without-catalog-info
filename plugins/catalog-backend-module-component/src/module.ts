import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node/alpha';
import { CustomProvider } from './CustomProvider';

export const catalogModuleComponent = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'component',
  register(reg) {
    reg.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
        scheduler: coreServices.scheduler,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ catalog, scheduler, config, logger }) {
        const provider = CustomProvider.fromConfig(config, { logger });

        const providerConfig = config.getConfig(
          'catalog.providers.customProvider.schedule',
        );

        scheduler.scheduleTask({
          id: 'my-custom-provider-sync',
          frequency: providerConfig.get('frequency'),
          timeout: providerConfig.get('timeout'),
          initialDelay: providerConfig.getOptional('initialDelay'),
          fn: async () => {
            await provider.run();
          },
        });

        catalog.addEntityProvider(provider);
      },
    });
  },
});