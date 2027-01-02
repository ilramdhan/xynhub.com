import { Picker } from "./picker";

export default function PrototypesLayout({ children }: LayoutProps<"/[locale]/dev/prototypes">) {
  return (
    <>
      {children}
      <Picker />
    </>
  );
}
