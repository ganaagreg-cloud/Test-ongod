import { StatusView } from '../src/components/StatusView';
import { openStore } from '../src/config/openStore';
import { mn } from '../src/i18n/mn';
import { Button } from '../src/ui';

/**
 * Blocking screen (SPEC I): the installed version is below the server's minimum. There is no way
 * past it except updating; the only action is to open the store page.
 */
export default function UpdateRequired() {
  return (
    <StatusView
      title={mn.update.title}
      text={mn.update.text}
      action={<Button label={mn.update.open} onPress={openStore} />}
    />
  );
}
