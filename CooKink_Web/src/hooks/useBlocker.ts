import { useContext, useEffect, useState } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';
import type { BlockerTx } from '../types/createRecipe';

export const useBlocker = (blocker: (tx: BlockerTx) => void, when = true) => {
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const [canBlock, setCanBlock] = useState(false);

  useEffect(() => {
    if (!when) {
      setCanBlock(false);
      return;
    }

    const block = (navigator as any)?.block;
    if (!block) {
      setCanBlock(false);
      return;
    }

    setCanBlock(true);
    const unblock = block((tx: any) => {
      const autoUnblock = () => unblock();
      const retry = () => {
        autoUnblock();
        tx.retry();
      };
      blocker({ ...tx, retry });
    });

    return unblock;
  }, [blocker, navigator, when]);

  return canBlock;
};
