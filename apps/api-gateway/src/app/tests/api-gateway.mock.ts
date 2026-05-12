import { ClientProxyMock } from '../../../../testing/src/tests/client-proxy.mock';
import { NestApplicationMock } from '../../../../testing/src/tests/nest-application.mock';

export class GatewayClientMock extends ClientProxyMock {}

export class ApiGatewayApplicationMock extends NestApplicationMock {}
