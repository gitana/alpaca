/**
 * Tests for the DOM helpers used on the render hot path (Alpaca.setAttrIfChanged, Alpaca.replaceWith) and for the
 * markers that container fields keep on their child items.
 */
import { describe, it, expect } from "vitest";
import { createAlpaca, loaded } from "./harness.js";

describe("Alpaca.setAttrIfChanged", () => {

    it("sets, skips unchanged, ignores undefined and removes on null", () => {
        const { Alpaca, document, $ } = createAlpaca({ flavor: "bootstrap" });
        const el = document.createElement("input");

        Alpaca.setAttrIfChanged(el, "name", "a");
        expect(el.getAttribute("name")).toBe("a");

        // unchanged value must not be written again
        let writes = 0;
        const original = el.setAttribute.bind(el);
        el.setAttribute = (n, v) => { writes++; original(n, v); };
        Alpaca.setAttrIfChanged(el, "name", "a");
        expect(writes).toBe(0);

        Alpaca.setAttrIfChanged(el, "name", "b");
        expect(writes).toBe(1);
        expect(el.getAttribute("name")).toBe("b");

        // like jQuery attr(), undefined is a no-op
        Alpaca.setAttrIfChanged(el, "name", undefined);
        expect(el.getAttribute("name")).toBe("b");

        // numbers are stringified, jQuery sets are supported
        Alpaca.setAttrIfChanged($(el), "data-i", 3);
        expect(el.getAttribute("data-i")).toBe("3");

        Alpaca.setAttrIfChanged(el, "name", null);
        expect(el.hasAttribute("name")).toBe(false);
    });
});

describe("Alpaca.replaceWith", () => {

    it("swaps an empty placeholder for an element in a single move", () => {
        const { Alpaca, document } = createAlpaca({ flavor: "bootstrap" });
        const parent = document.createElement("div");
        parent.innerHTML = "<span class='ph'></span><b>after</b>";
        const holder = document.createElement("div");
        const replacement = document.createElement("section");
        holder.appendChild(replacement);

        const result = Alpaca.replaceWith(parent.querySelector(".ph"), replacement);

        expect(result).toBe(replacement);
        expect(parent.innerHTML).toBe("<section></section><b>after</b>");
        expect(holder.children.length).toBe(0);
    });

    it("falls back to jQuery for non-trivial replacements", () => {
        const { Alpaca, document, $ } = createAlpaca({ flavor: "bootstrap" });
        const parent = document.createElement("div");
        parent.innerHTML = "<span class='ph'><i>x</i></span>";

        Alpaca.replaceWith(parent.querySelector(".ph"), $("<p>1</p><p>2</p>"));

        expect(parent.innerHTML).toBe("<p>1</p><p>2</p>");
    });
});

describe("container item markers", () => {

    it("keeps first / last / index markers on child items", async () => {
        const { render, $ } = createAlpaca({ flavor: "bootstrap" });
        const top = await render({
            data: { a: "1", b: "2", c: "3" },
            schema: { type: "object", properties: { a: { type: "string" }, b: { type: "string" }, c: { type: "string" } } },
            options: {},
            view: "bootstrap-edit"
        });
        await loaded(top);

        const items = $("#form .alpaca-container-item");
        expect(items.length).toBe(3);
        expect(items.eq(0).hasClass("alpaca-container-item-first")).toBe(true);
        expect(items.eq(1).hasClass("alpaca-container-item-first")).toBe(false);
        expect(items.eq(1).hasClass("alpaca-container-item-last")).toBe(false);
        expect(items.eq(2).hasClass("alpaca-container-item-last")).toBe(true);
        expect(items.map((i, e) => e.getAttribute("data-alpaca-container-item-index")).get()).toEqual(["0", "1", "2"]);

        // control names stay in sync
        expect($("#form input").map((i, e) => e.getAttribute("name")).get()).toEqual(["a", "b", "c"]);
    });

    it("renders the horizontal view wrapper and clear element once per control", async () => {
        const { render, $ } = createAlpaca({ flavor: "bootstrap" });
        const top = await render({
            data: { a: "1" },
            schema: { type: "object", properties: { a: { type: "string" } } },
            options: {},
            view: { parent: "bootstrap-edit", horizontal: true }
        });
        await loaded(top);

        const field = $("#form .alpaca-field-text");
        expect(field.find("> div.col-sm-9 > input").length).toBe(1);
        expect(field.find("> div[style='clear:both;']").length).toBe(1);
    });
});
