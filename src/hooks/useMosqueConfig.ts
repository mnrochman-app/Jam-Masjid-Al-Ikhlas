import { useCallback, useEffect, useState } from 'react';
import { syncService } from '../services/syncService';
import type { MosqueConfig, SyncStatus } from '../types/mosque';

export function useMosqueConfig() {
  const [config, setConfig] = useState<MosqueConfig>(() => syncService.loadLocal());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => syncService.getStatus());

  useEffect(() => {
    const unsubConfig = syncService.subscribeConfig((incoming) => {
      setConfig(incoming);
    });
    const unsubStatus = syncService.subscribeStatus((status) => {
      setSyncStatus(status);
    });
    return () => {
      unsubConfig();
      unsubStatus();
    };
  }, []);

  useEffect(() => {
    syncService.configurePolling(config.sync);
    return () => {
      syncService.stopPolling();
    };
  }, [
    config.sync.provider,
    config.sync.firebase.databaseURL,
    config.sync.firebase.nodePath,
    config.sync.restApi.endpointUrl,
    config.sync.restApi.pollIntervalSeconds,
  ]);

  const updateConfig = useCallback(
    async (updater: (prev: MosqueConfig) => MosqueConfig) => {
      const next = updater(config);
      await syncService.save(next);
    },
    [config]
  );

  const replaceConfig = useCallback(async (next: MosqueConfig) => {
    await syncService.save(next);
  }, []);

  const pullNow = useCallback(async () => {
    return syncService.pullRemote(config.sync);
  }, [config.sync]);

  const pushNow = useCallback(async () => {
    return syncService.pushToFirestore(config);
  }, [config]);

  const resetAll = useCallback(async () => {
    return syncService.resetToDefault();
  }, []);

  return {
    config,
    syncStatus,
    updateConfig,
    replaceConfig,
    pullNow,
    pushNow,
    resetAll,
  };
}
