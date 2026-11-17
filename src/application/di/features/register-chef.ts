import type { Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { ApplicationStores } from '@application/di/application-stores';
import type { ChefLookRepositoryInterface } from '@domain/chef/chef-look-repository-interface';
import { configureChefStore } from '@application/chef/chef-store';
import { LoadChefLookUseCase } from '@application/chef/load-chef-look-use-case';
import { SaveChefLookUseCase } from '@application/chef/save-chef-look-use-case';

export const registerChef = (container: Container): Pick<ApplicationStores, 'chefStore'> => {
  const repository = container.resolve<ChefLookRepositoryInterface>(TOKENS.ChefLookRepository);
  return { chefStore: configureChefStore({ load: new LoadChefLookUseCase(repository), save: new SaveChefLookUseCase(repository) }) };
};
