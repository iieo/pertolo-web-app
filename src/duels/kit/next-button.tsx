import { ActionButton } from './ui';
import { useTapGuard } from './use-tap-guard';

/**
 * Leads on to something new. It appears where the last move was tapped, so a double tap there must not
 * skip what the board just showed or uncover the other person's turn.
 */
export function NextButton({
  onClick,
  ...props
}: { onClick: () => void } & Omit<React.ComponentProps<typeof ActionButton>, 'onClick'>) {
  const ready = useTapGuard();
  return <ActionButton {...props} onClick={() => ready && onClick()} />;
}
