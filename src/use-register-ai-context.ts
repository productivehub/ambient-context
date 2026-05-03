import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { useInternalAIContext } from "./context";

/**
 * Registers a component's description in the ambient context map
 * while the component's element is intersecting the viewport (>= 10%).
 *
 * Returns a ref callback to attach to the element you want observed.
 *
 * @param key     stable string key — usually a product id, row id, etc.
 * @param context plain-string description to expose to the LLM
 */
export function useRegisterAIContext(
  key: string,
  context: string,
): (node: Element | null) => void {
  const { register, unregister } = useInternalAIContext();
  const { ref, inView } = useInView({ threshold: 0.1 });

  useEffect(() => {
    if (!inView) return;
    register(key, context);
    return () => unregister(key);
  }, [inView, key, context, register, unregister]);

  return ref;
}
