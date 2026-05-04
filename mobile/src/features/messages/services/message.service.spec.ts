import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiMock, isAxiosErrorMock } = vi.hoisted(() => ({
  apiMock: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
  isAxiosErrorMock: vi.fn(),
}));

vi.mock("../../../shared/config/api.config", () => ({
  default: apiMock,
}));

vi.mock("axios", () => ({
  default: {
    isAxiosError: isAxiosErrorMock,
  },
  isAxiosError: isAxiosErrorMock,
}));

import { messageService } from "./message.service";

describe("messageService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps conversation messages correctly", async () => {
    apiMock.get.mockResolvedValue({
      data: [
        {
          _id: "m1",
          sender: { _id: "u1", firstName: "Jean", lastName: "Dupont" },
          receiver: { _id: "u2", firstName: "Lina", lastName: "Rakoto" },
          content: "Salut",
          isRead: true,
          createdAt: "2026-04-25T10:00:00.000Z",
        },
      ],
    });

    const result = await messageService.getMessages("u2");

    expect(apiMock.get).toHaveBeenCalledWith("/messages/conversation/u2");
    expect(result).toEqual([
      {
        _id: "m1",
        sender: { _id: "u1", name: "Jean Dupont", avatar: undefined },
        recipient: { _id: "u2", name: "Lina Rakoto", avatar: undefined },
        content: "Salut",
        read: true,
        createdAt: "2026-04-25T10:00:00.000Z",
        rideId: undefined,
      },
    ]);
  });

  it("returns empty array on 401 conversations", async () => {
    const error401 = { response: { status: 401 } };
    apiMock.get.mockRejectedValue(error401);
    isAxiosErrorMock.mockReturnValue(true);

    const result = await messageService.getConversations();

    expect(result).toEqual([]);
  });

  it("sends a message and returns mapped payload", async () => {
    apiMock.post.mockResolvedValue({
      data: {
        _id: "m2",
        sender: { _id: "u1", name: "Jean" },
        receiver: { _id: "u3", name: "Miora" },
        content: "On se parle",
        read: false,
        createdAt: "2026-04-25T11:00:00.000Z",
      },
    });

    const result = await messageService.sendMessage("u3", "On se parle");

    expect(apiMock.post).toHaveBeenCalledWith("/messages", {
      receiverId: "u3",
      content: "On se parle",
    });
    expect(result._id).toBe("m2");
    expect(result.sender.name).toBe("Jean");
    expect(result.recipient.name).toBe("Miora");
  });
});
