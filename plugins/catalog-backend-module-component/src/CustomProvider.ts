import { Entity } from '@backstage/catalog-model';
import {
    EntityProvider,
    EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import {
    LoggerService,
    RootConfigService,
} from '@backstage/backend-plugin-api';
import axios from 'axios';

export class CustomProvider implements EntityProvider {
    private connection?: EntityProviderConnection;

    static fromConfig(
        config: RootConfigService,
        options: { logger: LoggerService },
    ) {
        const baseUrl = config.getString('catalog.providers.customProvider.baseUrl');

        return new CustomProvider({
            baseUrl,
            logger: options.logger,
        });
    }

    constructor(
        private readonly opts: {
            baseUrl: string;
            logger: LoggerService;
        },
    ) { }

    getProviderName(): string {
        return 'customProvider';
    }

    async connect(connection: EntityProviderConnection): Promise<void> {
        this.connection = connection;
    }

    async run() {
        if (!this.connection) {
            throw new Error('Provider not connected');
        }

        this.opts.logger.info(`[CustomProvider] Iniciando sincronização...`);

        const response = await axios.get(this.opts.baseUrl);
        const items = response.data;

        const entities: Entity[] = items.map((item: any) => ({
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: {
                name: item.name,
                description: item.description,
                annotations: {
                    'backstage.io/source': 'customProvider',
                    'backstage.io/managed-by-location': `url:${this.opts.baseUrl}`,
                    'backstage.io/managed-by-origin-location': `url:${this.opts.baseUrl}`,
                },
            },
            spec: {
                type: item.type || 'service',
                lifecycle: 'production',
                owner: item.owner || 'unknown',
            },
        }));

        this.opts.logger.info(
            `[CustomProvider] Encontradas ${entities.length} entidades`,
        );

        await this.connection.applyMutation({
            type: 'full',
            entities: entities.map(entity => ({
                entity,
                locationKey: this.getProviderName(),
            })),
        });

        this.opts.logger.info(`[CustomProvider] Sincronização concluída.`);
    }
}
