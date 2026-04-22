function goToPage(page) {
    window.location.href = page; // redirect to the new page
}

// Highlight current page in the navigation bar
document.addEventListener("DOMContentLoaded", function () {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach(link => {
        const onclickAttr = link.getAttribute("onclick");
        if (onclickAttr) {
            const match = onclickAttr.match(/goToPage\(['"]([^'"]+)['"]\)/);
            if (match && match[1]) {
                const linkPage = match[1].split("#")[0];
                if (linkPage === currentPage) {
                    link.classList.add("active");
                }
            }
        }
    });
});