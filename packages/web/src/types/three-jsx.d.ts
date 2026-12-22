import type { ThreeElements } from "@react-three/fiber";

// React Three Fiber's bundled augmentation targets the classic JSX namespace;
// this Next/React 19 setup needs the module JSX namespaces extended explicitly
// so elements like <mesh> and <meshStandardMaterial> typecheck in the build.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {
      primitive: ThreeElements["primitive"];
    }
  }
}

declare module "react/jsx-runtime" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {
      primitive: ThreeElements["primitive"];
    }
  }
}

declare module "react/jsx-dev-runtime" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {
      primitive: ThreeElements["primitive"];
    }
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {
      primitive: ThreeElements["primitive"];
    }
  }
}
