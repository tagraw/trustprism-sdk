import { TrustPrismSDK } from './client';
import { TrustPrismConfig } from './types';

export * from './types';
export * from './client';

/**
 * Factory method — the primary way to create a TrustPrism instance.
 *
 * @example
 * import TrustPrism from "@trustprism/sdk";
 * const tp = TrustPrism.init({ apiKey: "tp_dev_..." });
 */
const TrustPrism = {
    init(config: TrustPrismConfig): TrustPrismSDK {
        return new TrustPrismSDK(config);
    }
};

export default TrustPrism;
