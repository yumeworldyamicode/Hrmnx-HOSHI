#include <3ds.h>
#include <stdio.h>
#include <stdbool.h>
#include <stdint.h>

#define LANE_COUNT 4
#define TOUCH_SCREEN_WIDTH 320
#define TOUCH_LANE_WIDTH (TOUCH_SCREEN_WIDTH / LANE_COUNT)

static const u32 lane_keys[LANE_COUNT] = {
    KEY_A, KEY_B, KEY_X, KEY_Y
};

static const char *lane_names[LANE_COUNT] = {
    "A", "B", "X", "Y"
};

static int touch_lane_from_point(const touchPosition *touch) {
    if (touch->py >= 240) {
        return -1;
    }

    int lane = (int)touch->px / TOUCH_LANE_WIDTH;
    if (lane < 0 || lane >= LANE_COUNT) {
        return -1;
    }

    return lane;
}

int main(int argc, char **argv) {
    (void)argc;
    (void)argv;

    gfxInitDefault();

    PrintConsole top_screen;
    PrintConsole bottom_screen;

    consoleInit(GFX_TOP, &top_screen);
    consoleInit(GFX_BOTTOM, &bottom_screen);

    u32 score = 0;
    u32 frame_count = 0;
    bool running = true;

    while (aptMainLoop() && running) {
        hidScanInput();

        const u32 keys_down = hidKeysDown();
        const u32 keys_held = hidKeysHeld();

        if (keys_down & KEY_START) {
            running = false;
        }

        bool lane_held[LANE_COUNT] = { false, false, false, false };
        int pressed_lane = -1;

        for (int lane = 0; lane < LANE_COUNT; lane++) {
            lane_held[lane] = (keys_held & lane_keys[lane]) != 0;
            if (keys_down & lane_keys[lane]) {
                pressed_lane = lane;
                score += 1;
            }
        }

        touchPosition touch;
        hidTouchRead(&touch);
        const bool touching = (keys_held & KEY_TOUCH) != 0;
        const int active_touch_lane = touching ? touch_lane_from_point(&touch) : -1;

        if (touching && active_touch_lane >= 0) {
            lane_held[active_touch_lane] = true;
        }

        if (keys_down & KEY_TOUCH && active_touch_lane >= 0) {
            pressed_lane = active_touch_lane;
            score += 1;
        }

        consoleSelect(&top_screen);
        consoleClear();
        printf("\n");
        printf("             BOKU NO HOSHI\n");
        printf("                 僕の星\n\n");
        printf("        NINTENDO 3DS INPUT TEST\n\n");
        printf("        SCORE  %07lu\n", (unsigned long)score);
        printf("        FRAME  %lu\n", (unsigned long)frame_count);
        printf("\n");
        printf("  Bottom screen: gameplay prototype\n");
        printf("  START: exit prototype\n");

        consoleSelect(&bottom_screen);
        consoleClear();
        printf(" HYBRID INPUT TEST\n");
        printf(" Touch a lane or press A/B/X/Y.\n\n");

        for (int lane = 0; lane < LANE_COUNT; lane++) {
            printf(" +------------------------------+\n");
            printf(" | LANE %d  [%s]                 |\n", lane + 1, lane_names[lane]);
            printf(" |                              |\n");
            printf(" | %s\n", lane_held[lane] ? "             INPUT HELD" : "                                  ");
            printf(" |                              |\n");
            printf(" +------------------------------+\n");
        }

        if (pressed_lane >= 0) {
            printf("\n HIT INPUT: LANE %d\n", pressed_lane + 1);
        } else if (active_touch_lane >= 0) {
            printf("\n TOUCH: LANE %d\n", active_touch_lane + 1);
        } else {
            printf("\n Waiting for input...\n");
        }

        frame_count++;
        gfxFlushBuffers();
        gfxSwapBuffers();
        gspWaitForVBlank();
    }

    gfxExit();
    return 0;
}
