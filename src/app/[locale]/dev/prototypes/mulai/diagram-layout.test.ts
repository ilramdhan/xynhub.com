import { expect, test } from "vitest";
import en from "@/server/mock/fixtures/case-studies.en.json";
import id from "@/server/mock/fixtures/case-studies.id.json";
import { layoutDiagram } from "./diagram-layout";

// The drawing joins every node of a layer to the single node after it. This guards that it never
// shows a relation that is not in the data, or leaves one out.
test.each([...id, ...en].map((study) => [study.slug, study.diagram] as const))(
  "%s draws exactly the relations in the data",
  (_, diagram) => {
    const { hub, flows, loose, relations, apart } = layoutDiagram(diagram);
    expect(hub).toBeDefined();
    expect(apart).toEqual([]);
    expect([...flows.flat(2), ...loose]).toHaveLength(diagram.nodes.length - 1);

    const drawn = flows.flatMap((layers) =>
      layers.slice(1).flatMap((layer, i) => {
        expect(layer).toHaveLength(1);
        return layers[i]!.map((from) => `${from.id} ${layer[0]!.id}`);
      }),
    );
    expect(drawn.sort()).toEqual(relations.map(({ from, to }) => `${from} ${to}`).sort());
  },
);
