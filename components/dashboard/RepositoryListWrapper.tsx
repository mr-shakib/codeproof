'use client';

import { RepositoryList } from './RepositoryList';
import type { Repository } from '@/types';

interface RepositoryListWrapperProps {
  repositories: Repository[];
}

export function RepositoryListWrapper({ repositories }: RepositoryListWrapperProps) {
  return <RepositoryList initialRepositories={repositories} />;
}
