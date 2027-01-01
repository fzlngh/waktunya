package main

import (
	"strings"
	"testing"
)

func TestValidateActionURL(t *testing.T) {
	tests := []struct {
		name  string
		value string
		valid bool
	}{
		{name: "empty is allowed", value: "", valid: true},
		{name: "https is allowed", value: "https://example.com/launch", valid: true},
		{name: "http is allowed", value: "http://example.com", valid: true},
		{name: "javascript is rejected", value: "javascript:alert(1)", valid: false},
		{name: "hostless url is rejected", value: "https:///path", valid: false},
		{name: "relative url is rejected", value: "/launch", valid: false},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			err := validateActionURL(test.value)
			if (err == nil) != test.valid {
				t.Fatalf("validateActionURL(%q) error = %v, want valid=%t", test.value, err, test.valid)
			}
		})
	}
}

func TestMakeSlug(t *testing.T) {
	slug, err := makeSlug("Webinar Launch 2027!")
	if err != nil {
		t.Fatalf("makeSlug returned error: %v", err)
	}
	if !strings.HasPrefix(slug, "webinar-launch-2027-") {
		t.Fatalf("unexpected slug %q", slug)
	}
	if len(slug) > 64 {
		t.Fatalf("slug length = %d, want <= 64", len(slug))
	}
}

func TestValidTheme(t *testing.T) {
	for _, theme := range []string{"dark", "light", "blue", "red"} {
		if !validTheme(theme) {
			t.Errorf("validTheme(%q) = false", theme)
		}
	}
	if validTheme("yellow") {
		t.Fatal("validTheme accepted an unsupported theme")
	}
}
