const mapElement = document.getElementById("map");

if (mapElement) {
    const mapToken = mapElement.dataset.mapToken;
    let coordinates = [];

    try {
        coordinates = JSON.parse(mapElement.dataset.center || "[]");
    } catch (e) {
        coordinates = [];
    }

    if (!mapToken) {
        mapElement.textContent = "Add a Mapbox token to enable the map preview.";
    } else if (typeof mapboxgl === "undefined") {
        mapElement.textContent = "Mapbox library failed to load.";
    } else if (!Array.isArray(coordinates) || coordinates.length !== 2) {
        mapElement.textContent = "Location coordinates are unavailable for this listing.";
    } else {
        const map = new mapboxgl.Map({
            accessToken: mapToken,
            container: mapElement,
            style: "mapbox://styles/mapbox/streets-v12",
            center: coordinates,
            zoom: 9,
        });

        map.addControl(new mapboxgl.NavigationControl());

        const popupContent = document.createElement("div");
        const location = document.createElement("h5");
        const note = document.createElement("p");
        location.textContent = mapElement.dataset.location;
        note.textContent = "Exact location provided after booking";
        popupContent.append(location, note);

        new mapboxgl.Marker({ color: "#fe424d" })
            .setLngLat(coordinates)
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupContent))
            .addTo(map);
    }
}