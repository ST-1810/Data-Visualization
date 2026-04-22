document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector("header");
    const insertTarget = header || document.body;

    const links = [
        { text: "Overall Stacked Chart", href: "#stackedBarSection", fallback: "#sec1" },
        { text: "Filter 1 – Age Group", href: "#filter1Section", fallback: "#sec1" },
        { text: "Filter 2 – Monthly Trend", href: "#filter2Section", fallback: "#headings" },
        { text: "Filter 3 – Jurisdiction", href: "#filter3Section", fallback: "#headings" }
    ];

    const navDiv = document.createElement("div");
    navDiv.id = "navBar";
    navDiv.style.width = "100%";
    navDiv.style.display = "flex";
    navDiv.style.gap = "12px";
    navDiv.style.padding = "10px 0";
    navDiv.style.marginBottom = "10px";
    navDiv.style.borderBottom = "2px solid #eee";
    navDiv.style.fontFamily = "sans-serif";
    navDiv.style.fontSize = "15px";

    // helper to set active link
    function setActive(href) {
        navDiv.querySelectorAll(".nav-link").forEach(a => {
            const isActive = a.dataset.href === href || (href === "" && a === navDiv.querySelector(".nav-link"));
            a.classList.toggle("active", isActive);
            a.setAttribute("aria-current", isActive ? "true" : "false");
        });
    }

    links.forEach(l => {
        const a = document.createElement("a");
        a.className = "nav-link";
        a.href = l.href;
        a.textContent = l.text;
        a.dataset.href = l.href;
        a.style.cursor = "pointer";
        a.style.textDecoration = "none";
        a.style.color = "#222";
        a.style.padding = "6px 10px";
        a.setAttribute("role", "link");
        a.setAttribute("tabindex", "0");
        a.setAttribute("aria-current", "false");

        a.addEventListener("click", (ev) => {
            ev.preventDefault();
            // navigation helper if present
            if (typeof goToPage === "function") goToPage(l.href);
            else {
                const target = document.querySelector(l.href) || document.querySelector(l.fallback);
                if (target) target.scrollIntoView({ behavior: "smooth" });
                else window.location.hash = l.href;
            }
            setActive(l.href);
        });

        // keyboard accessibility
        a.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                a.click();
            }
        });

        navDiv.appendChild(a);
    });

    if (header) header.appendChild(navDiv);
    else insertTarget.insertAdjacentElement("afterbegin", navDiv);

    // set initial active based on hash or default to first link
    const initial = window.location.hash || links[0].href || "";
    setActive(initial);

    // update active state when hash changes (back/forward)
    window.addEventListener("hashchange", () => setActive(window.location.hash || links[0].href));
});