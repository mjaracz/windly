import { RepositoryMock } from '../../../testing/src/tests/repository.mock';
import type { NotificationLogEntity } from '../notification-log.entity';

export class NotificationLogRepositoryMock extends RepositoryMock<NotificationLogEntity> {
  constructor() {
    super('id');
  }
}
