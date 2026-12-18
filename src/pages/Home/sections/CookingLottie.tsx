import Lottie from "lottie-react";
import { useReducedMotion } from "framer-motion";
import cookingAnimation from "../../../assets/animations/cooking.json";

/** Loaded lazily so the Lottie runtime stays out of the first bundle. */
const CookingLottie = () => {
  const reduceMotion = useReducedMotion();
  return (
    <Lottie
      animationData={cookingAnimation}
      loop={!reduceMotion}
      autoplay={!reduceMotion}
      aria-hidden="true"
    />
  );
};

export default CookingLottie;
